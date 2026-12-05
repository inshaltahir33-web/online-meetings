import {
  app,
  BrowserWindow,
  ipcMain,
  Menu,
  nativeImage,
  Notification,
  powerMonitor,
  shell,
  Tray,
} from 'electron';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { HELLO_KEY, HELLO_VALUE } from '../core/hello';
import { detectMeetingLink } from '../core/reminders';
import type { ScheduledItem } from '../core/schedule';
import { closeDb, getSetting, openDb, setSetting } from './db/db';
import { createRemindersRepo, type RemindersRepo } from './db/remindersRepo';
import { createTasksRepo } from './db/tasksRepo';
import { registerRemindersIpc } from './ipc/remindersIpc';
import { registerTasksIpc } from './ipc/tasksIpc';
import { log } from './log';
import { NotificationScheduler } from './notifications/scheduler';
import {
  actionForIndex,
  buildReminderToastXml,
  type ReminderToastAction,
} from './notifications/reminderToast';

const devUrl = process.env['VITE_DEV_SERVER_URL'];
const APP_TITLE = 'Online Meetings for Desktop';

let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let scheduler: NotificationScheduler | null = null;
let reminders: RemindersRepo | null = null;
let quitting = false;
/** Setting "minimize to tray on close": on unless explicitly turned off. */
const MINIMIZE_TO_TRAY_KEY = 'minimizeToTrayOnClose';
/** Shown toasts, kept so their click handlers are not garbage-collected. */
const toasts = new Set<Notification>();

function showWindow(): void {
  if (!mainWindow) {
    createWindow();
    return;
  }
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  mainWindow.focus();
}

/** Orange rounded tile drawn from raw pixels, so no image file is needed. */
function trayIcon(): Electron.NativeImage {
  const size = 32;
  const buffer = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = Math.max(6 - x, x - (size - 7), 0);
      const dy = Math.max(6 - y, y - (size - 7), 0);
      const inside = dx * dx + dy * dy <= 36;
      const i = (y * size + x) * 4;
      buffer[i] = 0x3a; // B
      buffer[i + 1] = 0x8c; // G
      buffer[i + 2] = 0xf0; // R
      buffer[i + 3] = inside ? 0xff : 0;
    }
  }
  return nativeImage.createFromBitmap(buffer, { width: size, height: size });
}

function createTray(): void {
  tray = new Tray(trayIcon());
  tray.setToolTip(APP_TITLE);
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: 'Open', click: showWindow },
      { label: 'Quit', click: () => app.quit() },
    ]),
  );
  tray.on('click', showWindow);
}

function showToast(item: ScheduledItem): void {
  if (!Notification.isSupported()) {
    log(`toast: Notification.isSupported() is false; dropped "${item.title}"`);
    return;
  }
  const toast = new Notification({ title: item.title, body: item.body });
  toasts.add(toast);
  toast.on('show', () => log(`toast: shown "${item.title}"`));
  toast.on('click', showWindow);
  toast.on('close', () => toasts.delete(toast));
  toast.on('failed', (_event, error) => {
    toasts.delete(toast);
    log(`toast: failed "${item.title}": ${error}`);
  });
  toast.show();
}

const REMINDER_PREFIX = 'reminder:';

function remindersChanged(): void {
  scheduler?.refresh();
  mainWindow?.webContents.send('reminders:changed');
}

function runReminderAction(id: string, action: ReminderToastAction, joinUrl: string | null): void {
  log(`toast: reminder ${id} action ${action}`);
  if (action === 'join' && joinUrl) void shell.openExternal(joinUrl);
  else if (action === 'snooze') reminders?.snooze(id);
  else if (action === 'done') reminders?.dismiss(id);
  remindersChanged();
}

function showReminderToast(id: string): void {
  const reminder = reminders?.get(id);
  if (!reminder) return;
  fireReminderToast(id, reminder);
  // Schedule the next repeat, after the scheduler has finished its current pass.
  setImmediate(() => {
    reminders?.markFired(id);
    remindersChanged();
  });
}

function fireReminderToast(
  id: string,
  reminder: { title: string; notes: string; snoozeMin: number },
): void {
  if (!Notification.isSupported()) return;
  const joinUrl = detectMeetingLink(reminder.notes);
  const options: Electron.NotificationConstructorOptions =
    process.platform === 'win32'
      ? {
          toastXml: buildReminderToastXml({
            title: reminder.title,
            body: reminder.notes,
            snoozeMin: reminder.snoozeMin,
            joinUrl,
          }),
        }
      : { title: reminder.title, body: reminder.notes };
  log(
    `toast: new Notification options keys=[${Object.keys(options).join(',')}] toastXml=${options.toastXml ?? 'none'}`,
  );
  const toast = new Notification(options);
  toasts.add(toast);
  toast.on('show', () => log(`toast: shown reminder "${reminder.title}"`));
  toast.on('click', showWindow);
  toast.on('action', (_event, index) => {
    const action = actionForIndex(index, joinUrl);
    if (action) runReminderAction(id, action, joinUrl);
  });
  toast.on('close', () => toasts.delete(toast));
  toast.on('failed', (_event, error) => {
    toasts.delete(toast);
    log(`toast: failed reminder "${reminder.title}": ${error}`);
  });
  log(
    `toast: reminder xml ${process.platform === 'win32' ? 'toastXml' : 'plain'} actions=${joinUrl ? 'join,' : ''}snooze,done`,
  );
  toast.show();
}

function notifyItem(item: ScheduledItem): void {
  if (item.key.startsWith(REMINDER_PREFIX))
    showReminderToast(item.key.slice(REMINDER_PREFIX.length));
  else showToast(item);
}

function startScheduler(): void {
  const db = openDb();
  const tasks = createTasksRepo(db, { now: Date.now, newId: randomUUID });
  const repo = createRemindersRepo(db, { now: Date.now, newId: randomUUID });
  reminders = repo;
  repo.catchUp();
  scheduler = new NotificationScheduler(notifyItem, log);
  registerTasksIpc(tasks, () => scheduler?.refresh());
  registerRemindersIpc(repo, () => scheduler?.refresh());
  scheduler.addSource(tasks.scheduled);
  scheduler.addSource(repo.scheduled);
  powerMonitor.on('resume', () => {
    repo.catchUp();
    remindersChanged();
  });
}

function createWindow(): void {
  Menu.setApplicationMenu(null);
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 1000,
    minHeight: 680,
    title: APP_TITLE,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  mainWindow = win;
  win.on('close', (event) => {
    if (quitting || getSetting(MINIMIZE_TO_TRAY_KEY) === 'false') return;
    event.preventDefault();
    win.hide();
  });
  win.on('closed', () => {
    mainWindow = null;
  });
  // The page <title> must not replace the native title.
  win.on('page-title-updated', (event) => event.preventDefault());
  if (devUrl) {
    void win.loadURL(devUrl);
  } else {
    void win.loadFile(path.join(__dirname, '..', '..', 'dist-renderer', 'index.html'));
  }
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', showWindow);
}

// Windows toasts are attributed to this id, so it must be set before any Notification (dev and prod).
app.setAppUserModelId('com.bindlabs.onlinemeetings');

function startApp(): void {
  setSetting(HELLO_KEY, HELLO_VALUE);
  ipcMain.handle('settings:get', (_event, key: unknown) =>
    typeof key === 'string' ? getSetting(key) : null,
  );
  ipcMain.handle('settings:set', (_event, key: unknown, value: unknown) => {
    if (typeof key === 'string' && typeof value === 'string') setSetting(key, value);
  });
  log(
    `startup: v${app.getVersion()} packaged=${app.isPackaged} AUMID=com.bindlabs.onlinemeetings ` +
      `Notification.isSupported=${Notification.isSupported()}`,
  );
  if (!app.isPackaged) {
    ipcMain.handle('dev:test-notification', () => {
      const supported = Notification.isSupported();
      log(`test notification requested (supported=${supported})`);
      showToast({
        key: 'dev:test',
        at: Date.now(),
        title: 'Test notification',
        body: 'If you can read this, toasts work.',
      });
      return supported;
    });
    ipcMain.handle('dev:test-minimal-toast', () => {
      const toastXml =
        '<toast><visual><binding template="ToastGeneric"><text>Minimal toastXml</text></binding></visual>' +
        '<actions><action content="Hello" arguments="action=0" activationType="foreground"/></actions></toast>';
      log(`toast: minimal toastXml=${toastXml}`);
      const toast = new Notification({ toastXml });
      toasts.add(toast);
      toast.on('show', () => log('toast: minimal shown'));
      toast.on('failed', (_e, error) => log(`toast: minimal failed: ${error}`));
      toast.on('action', (_e, index) => log(`toast: minimal action ${index}`));
      toast.on('click', () => log('toast: minimal click'));
      toast.on('close', () => toasts.delete(toast));
      toast.show();
      return Notification.isSupported();
    });
    ipcMain.handle('dev:test-reminder-toast', () => {
      fireReminderToast('dev-test', {
        title: 'Test reminder',
        notes: 'Join: https://meet.example.com/abc-defg-hij',
        snoozeMin: 5,
      });
      return Notification.isSupported();
    });
  }
  startScheduler();
  createWindow();
  createTray();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
}

process.on('unhandledRejection', (reason) => log(`unhandled rejection: ${String(reason)}`));
process.on('uncaughtException', (error) =>
  log(`uncaught exception: ${error.stack ?? String(error)}`),
);

app
  .whenReady()
  .then(startApp)
  .catch((error: unknown) => log(`startup failed: ${String(error)}`));

app.on('before-quit', () => {
  quitting = true;
});

app.on('window-all-closed', () => {
  scheduler?.stop();
  closeDb();
  if (process.platform !== 'darwin') app.quit();
});

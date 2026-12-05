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
import { type ActivationPlan, DEEP_LINK_PROTOCOL, planActivation } from '../core/deepLink';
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

/** Join links of shown reminder toasts, for a Join pressed on a reminder not in the db (dev test). */
const reminderJoinUrls = new Map<string, string>();

/** Applies a toast button silently: never shows or focuses the window. */
function runReminderAction(id: string, action: ReminderToastAction): void {
  log(`toast: reminder ${id} action received: ${action}`);
  // The toast is already gone from screen; drop our handle so a stale one is never re-closed later.
  reminderToasts.delete(id);
  const notes = reminders?.get(id)?.notes;
  const joinUrl = (notes ? detectMeetingLink(notes) : null) ?? reminderJoinUrls.get(id) ?? null;
  if (action === 'join') {
    if (joinUrl) void shell.openExternal(joinUrl);
    log(`toast: reminder ${id} join applied (${joinUrl ? 'opened link' : 'no link found'})`);
  } else if (action === 'snooze') {
    const snoozed = reminders?.snooze(id);
    log(
      snoozed?.snoozedUntil
        ? `toast: reminder ${id} snooze applied; next fire at ${new Date(snoozed.snoozedUntil).toISOString()}`
        : `toast: reminder ${id} snooze not applied (reminder not found)`,
    );
  } else {
    const done = reminders?.dismiss(id);
    log(
      `toast: reminder ${id} done ${done ? 'applied; no more alerts this occurrence' : 'not applied (reminder not found)'}`,
    );
  }
  remindersChanged();
}

function showReminderToast(id: string): void {
  const reminder = reminders?.get(id);
  if (!reminder) return;
  // Persist "fired" before the toast shows, so nothing can fire this occurrence twice.
  reminders?.markFired(id);
  fireReminderToast(id, reminder);
  // No scheduler refresh here: it is mid-pass and re-reads its sources itself.
  mainWindow?.webContents.send('reminders:changed');
}

/** One toast per reminder: showing a new one replaces the old one (Electron has no toast tag). */
const reminderToasts = new Map<string, Electron.Notification>();

function fireReminderToast(
  id: string,
  reminder: { title: string; notes: string; snoozeMin: number },
): void {
  if (!Notification.isSupported()) return;
  reminderToasts.get(id)?.close();
  const joinUrl = detectMeetingLink(reminder.notes);
  if (joinUrl) reminderJoinUrls.set(id, joinUrl);
  const options: Electron.NotificationConstructorOptions =
    process.platform === 'win32'
      ? {
          toastXml: buildReminderToastXml({
            id,
            title: reminder.title,
            body: reminder.notes,
            snoozeMin: reminder.snoozeMin,
            joinUrl,
          }),
        }
      : { title: reminder.title, body: reminder.notes };
  const toast = new Notification(options);
  toasts.add(toast);
  reminderToasts.set(id, toast);
  const forget = () => {
    toasts.delete(toast);
    if (reminderToasts.get(id) === toast) reminderToasts.delete(id);
  };
  toast.on('show', () => log(`toast: shown reminder ${id} "${reminder.title}"`));
  // Fallbacks only: the body and buttons normally arrive as protocol activations (see runActivation).
  toast.on('click', () => {
    log(`toast: reminder ${id} body click event`);
    showWindow();
  });
  // Fallback only: buttons normally arrive as protocol activations (see handleDeepLink).
  toast.on('action', (_event, index) => {
    log(`toast: reminder ${id} button index ${index}`);
    const action = actionForIndex(index, joinUrl);
    if (action) runReminderAction(id, action);
  });
  toast.on('close', forget);
  toast.on('failed', (_event, error) => {
    forget();
    log(`toast: failed reminder "${reminder.title}": ${error}`);
  });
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

/** Carries out an activation; only plans with showWindow touch the window (spec: reminder actions are silent). */
function runActivation(plan: ActivationPlan): void {
  switch (plan.kind) {
    case 'reminder':
      runReminderAction(plan.id, plan.action);
      break;
    case 'join':
      // TODO(spec 14): validate with isAllowedHost and open the in-app meeting.
      log(`deep link: join requested for ${plan.url}`);
      break;
    case 'ignore':
      log(`deep link: ignored invalid "${plan.raw}"`);
      break;
    case 'open':
      break;
  }
  if (plan.showWindow) showWindow();
}

/** How this process was launched; a toast-button launch starts hidden in the tray. */
const startupPlan = planActivation(process.argv);
/** Activations from a second instance that arrived before startApp finished. */
const pendingActivations: ActivationPlan[] = [];
let started = false;

// The lock must be taken before anything starts, so a protocol launch never runs a second
// scheduler: the second instance forwards its argv (via 'second-instance') and quits.
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  log(
    `startup: another instance is running; forwarding ${JSON.stringify(process.argv.slice(1))} and quitting`,
  );
  app.quit();
} else {
  app.on('second-instance', (_event, argv) => {
    const plan = planActivation(argv);
    log(
      `second-instance: argv ${JSON.stringify(argv.slice(1))} -> ${plan.kind} (showWindow=${plan.showWindow})`,
    );
    if (started) runActivation(plan);
    else pendingActivations.push(plan);
  });
}

// Packaged (MSIX) builds register the protocol in the manifest; dev registers electron.exe + app path.
if (gotLock && process.defaultApp && process.argv[1]) {
  app.setAsDefaultProtocolClient(DEEP_LINK_PROTOCOL, process.execPath, [
    path.resolve(process.argv[1]),
  ]);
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
  createTray();
  log(`startup: launch plan ${startupPlan.kind} (showWindow=${startupPlan.showWindow})`);
  runActivation(startupPlan);
  started = true;
  for (const plan of pendingActivations.splice(0)) runActivation(plan);
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
}

process.on('unhandledRejection', (reason) => log(`unhandled rejection: ${String(reason)}`));
process.on('uncaughtException', (error) =>
  log(`uncaught exception: ${error.stack ?? String(error)}`),
);

if (gotLock) {
  app
    .whenReady()
    .then(startApp)
    .catch((error: unknown) => log(`startup failed: ${String(error)}`));
}

app.on('before-quit', () => {
  quitting = true;
});

app.on('window-all-closed', () => {
  scheduler?.stop();
  closeDb();
  if (process.platform !== 'darwin') app.quit();
});

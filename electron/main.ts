import {
  app,
  BrowserWindow,
  ipcMain,
  Menu,
  nativeImage,
  Notification,
  powerMonitor,
  Tray,
} from 'electron';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { HELLO_KEY, HELLO_VALUE } from '../core/hello';
import type { ScheduledItem } from '../core/schedule';
import { closeDb, getSetting, openDb, setSetting } from './db/db';
import { createTasksRepo } from './db/tasksRepo';
import { registerTasksIpc } from './ipc/tasksIpc';
import { log } from './log';
import { NotificationScheduler } from './notifications/scheduler';

const devUrl = process.env['VITE_DEV_SERVER_URL'];
const APP_TITLE = 'Online Meetings for Desktop';

let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let scheduler: NotificationScheduler | null = null;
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

function startScheduler(): void {
  const tasks = createTasksRepo(openDb(), { now: Date.now, newId: randomUUID });
  scheduler = new NotificationScheduler(showToast, log);
  registerTasksIpc(tasks, () => scheduler?.refresh());
  scheduler.addSource(tasks.scheduled);
  powerMonitor.on('resume', () => scheduler?.refresh());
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

void app.whenReady().then(() => {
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
  }
  startScheduler();
  createWindow();
  createTray();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  scheduler?.stop();
  closeDb();
  if (process.platform !== 'darwin') app.quit();
});

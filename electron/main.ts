import { app, BrowserWindow, ipcMain } from 'electron';
import path from 'node:path';
import { HELLO_KEY, HELLO_VALUE } from '../core/hello';
import { closeDb, getSetting, setSetting } from './db/db';

const devUrl = process.env['VITE_DEV_SERVER_URL'];

function createWindow(): void {
  const win = new BrowserWindow({
    width: 1100,
    height: 720,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  if (devUrl) {
    void win.loadURL(devUrl);
  } else {
    void win.loadFile(path.join(__dirname, '..', '..', 'dist-renderer', 'index.html'));
  }
}

void app.whenReady().then(() => {
  setSetting(HELLO_KEY, HELLO_VALUE);
  ipcMain.handle('settings:get', (_event, key: unknown) =>
    typeof key === 'string' ? getSetting(key) : null,
  );
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  closeDb();
  if (process.platform !== 'darwin') app.quit();
});

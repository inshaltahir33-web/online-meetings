import { contextBridge, ipcRenderer } from 'electron';

const api = {
  getSetting: (key: string): Promise<string | null> => ipcRenderer.invoke('settings:get', key),
  setSetting: (key: string, value: string): Promise<void> =>
    ipcRenderer.invoke('settings:set', key, value),
};

export type PreloadApi = typeof api;

contextBridge.exposeInMainWorld('api', api);

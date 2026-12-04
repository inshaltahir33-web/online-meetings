import { contextBridge, ipcRenderer } from 'electron';

const api = {
  getSetting: (key: string): Promise<string | null> => ipcRenderer.invoke('settings:get', key),
};

export type PreloadApi = typeof api;

contextBridge.exposeInMainWorld('api', api);

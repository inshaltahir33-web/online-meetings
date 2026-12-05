import { contextBridge, ipcRenderer } from 'electron';
import type { Task, TaskInput } from '../core/tasks';

const api = {
  getSetting: (key: string): Promise<string | null> => ipcRenderer.invoke('settings:get', key),
  setSetting: (key: string, value: string): Promise<void> =>
    ipcRenderer.invoke('settings:set', key, value),
  /** Dev builds only answer; packaged builds have no handler. */
  sendTestNotification: (): Promise<boolean> => ipcRenderer.invoke('dev:test-notification'),
  tasks: {
    list: (): Promise<Task[]> => ipcRenderer.invoke('tasks:list'),
    create: (input: TaskInput): Promise<Task> => ipcRenderer.invoke('tasks:create', input),
    update: (id: string, input: TaskInput): Promise<Task | null> =>
      ipcRenderer.invoke('tasks:update', id, input),
    complete: (id: string): Promise<Task | null> => ipcRenderer.invoke('tasks:complete', id),
    uncomplete: (id: string): Promise<Task | null> => ipcRenderer.invoke('tasks:uncomplete', id),
    remove: (id: string): Promise<boolean> => ipcRenderer.invoke('tasks:delete', id),
  },
};

export type PreloadApi = typeof api;
export type TasksApi = PreloadApi['tasks'];

contextBridge.exposeInMainWorld('api', api);

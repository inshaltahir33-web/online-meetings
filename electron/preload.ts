import { contextBridge, ipcRenderer } from 'electron';
import type { Reminder, ReminderInput } from '../core/reminders';
import type { Task, TaskInput } from '../core/tasks';

const api = {
  getSetting: (key: string): Promise<string | null> => ipcRenderer.invoke('settings:get', key),
  setSetting: (key: string, value: string): Promise<void> =>
    ipcRenderer.invoke('settings:set', key, value),
  /** Dev builds only answer; packaged builds have no handler. */
  sendTestNotification: (): Promise<boolean> => ipcRenderer.invoke('dev:test-notification'),
  /** Dev builds only: fires a reminder toast with Join/Snooze/Done buttons now. */
  sendTestReminderToast: (): Promise<boolean> => ipcRenderer.invoke('dev:test-reminder-toast'),
  /** Dev builds only: a hard-coded one-text, one-action toastXml. */
  sendTestMinimalToast: (): Promise<boolean> => ipcRenderer.invoke('dev:test-minimal-toast'),
  tasks: {
    list: (): Promise<Task[]> => ipcRenderer.invoke('tasks:list'),
    create: (input: TaskInput): Promise<Task> => ipcRenderer.invoke('tasks:create', input),
    update: (id: string, input: TaskInput): Promise<Task | null> =>
      ipcRenderer.invoke('tasks:update', id, input),
    complete: (id: string): Promise<Task | null> => ipcRenderer.invoke('tasks:complete', id),
    uncomplete: (id: string): Promise<Task | null> => ipcRenderer.invoke('tasks:uncomplete', id),
    remove: (id: string): Promise<boolean> => ipcRenderer.invoke('tasks:delete', id),
  },
  reminders: {
    list: (): Promise<Reminder[]> => ipcRenderer.invoke('reminders:list'),
    create: (input: ReminderInput): Promise<Reminder> =>
      ipcRenderer.invoke('reminders:create', input),
    update: (id: string, input: ReminderInput): Promise<Reminder | null> =>
      ipcRenderer.invoke('reminders:update', id, input),
    setEnabled: (id: string, enabled: boolean): Promise<Reminder | null> =>
      ipcRenderer.invoke('reminders:set-enabled', id, enabled),
    remove: (id: string): Promise<boolean> => ipcRenderer.invoke('reminders:delete', id),
    /** Runs when the main process changed reminders (toast Snooze/Done, next repeat). Returns an unsubscribe. */
    onChanged: (callback: () => void): (() => void) => {
      const listener = () => callback();
      ipcRenderer.on('reminders:changed', listener);
      return () => ipcRenderer.removeListener('reminders:changed', listener);
    },
  },
};

export type PreloadApi = typeof api;
export type TasksApi = PreloadApi['tasks'];
export type RemindersApi = PreloadApi['reminders'];

contextBridge.exposeInMainWorld('api', api);

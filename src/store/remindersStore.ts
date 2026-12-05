import { create } from 'zustand';
import type { Reminder, ReminderInput } from '../../core/reminders';
import type { RemindersApi } from '../../electron/preload';

export interface RemindersState {
  status: 'loading' | 'ready' | 'error';
  reminders: Reminder[];
  /** Loads the list; `quiet` skips the loading state (used for background refreshes). */
  load: (quiet?: boolean) => Promise<void>;
  create: (input: ReminderInput) => Promise<void>;
  update: (id: string, input: ReminderInput) => Promise<void>;
  setEnabled: (id: string, enabled: boolean) => Promise<void>;
  remove: (id: string) => Promise<void>;
  /** Reloads quietly whenever the main process changes reminders. Returns an unsubscribe. */
  watch: () => () => void;
}

export function createRemindersStore(api: RemindersApi) {
  return create<RemindersState>()((set, get) => {
    const replace = (reminder: Reminder | null) => {
      if (reminder) {
        set((s) => ({ reminders: s.reminders.map((r) => (r.id === reminder.id ? reminder : r)) }));
      }
    };
    return {
      status: 'loading',
      reminders: [],
      load: async (quiet = false) => {
        if (!quiet) set({ status: 'loading' });
        try {
          set({ status: 'ready', reminders: await api.list() });
        } catch {
          set({ status: 'error' });
        }
      },
      create: async (input) => {
        const reminder = await api.create(input);
        set((s) => ({ reminders: [...s.reminders, reminder] }));
      },
      update: async (id, input) => replace(await api.update(id, input)),
      setEnabled: async (id, enabled) => replace(await api.setEnabled(id, enabled)),
      watch: () => api.onChanged(() => void get().load(true)),
      remove: async (id) => {
        if (await api.remove(id)) {
          set((s) => ({ reminders: s.reminders.filter((r) => r.id !== id) }));
        }
      },
    };
  });
}

export const useRemindersStore = createRemindersStore({
  list: () => window.api.reminders.list(),
  create: (input) => window.api.reminders.create(input),
  update: (id, input) => window.api.reminders.update(id, input),
  setEnabled: (id, enabled) => window.api.reminders.setEnabled(id, enabled),
  remove: (id) => window.api.reminders.remove(id),
  onChanged: (callback) => window.api.reminders.onChanged(callback),
});

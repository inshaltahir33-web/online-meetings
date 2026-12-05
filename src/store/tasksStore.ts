import { create } from 'zustand';
import type { Task, TaskInput } from '../../core/tasks';
import type { TasksApi } from '../../electron/preload';

export interface TasksState {
  status: 'loading' | 'ready' | 'error';
  tasks: Task[];
  load: () => Promise<void>;
  create: (input: TaskInput) => Promise<void>;
  update: (id: string, input: TaskInput) => Promise<void>;
  complete: (id: string) => Promise<void>;
  uncomplete: (id: string) => Promise<void>;
  remove: (id: string) => Promise<void>;
}

export function createTasksStore(api: TasksApi) {
  return create<TasksState>()((set) => {
    const replace = (task: Task | null) => {
      if (task) set((s) => ({ tasks: s.tasks.map((t) => (t.id === task.id ? task : t)) }));
    };
    return {
      status: 'loading',
      tasks: [],
      load: async () => {
        set({ status: 'loading' });
        try {
          set({ status: 'ready', tasks: await api.list() });
        } catch {
          set({ status: 'error' });
        }
      },
      create: async (input) => {
        const task = await api.create(input);
        set((s) => ({ tasks: [...s.tasks, task] }));
      },
      update: async (id, input) => replace(await api.update(id, input)),
      complete: async (id) => replace(await api.complete(id)),
      uncomplete: async (id) => replace(await api.uncomplete(id)),
      remove: async (id) => {
        if (await api.remove(id)) set((s) => ({ tasks: s.tasks.filter((t) => t.id !== id) }));
      },
    };
  });
}

export const useTasksStore = createTasksStore({
  list: () => window.api.tasks.list(),
  create: (input) => window.api.tasks.create(input),
  update: (id, input) => window.api.tasks.update(id, input),
  complete: (id) => window.api.tasks.complete(id),
  uncomplete: (id) => window.api.tasks.uncomplete(id),
  remove: (id) => window.api.tasks.remove(id),
});

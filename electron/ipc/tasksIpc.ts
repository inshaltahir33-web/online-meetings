import { ipcMain } from 'electron';
import { parseTaskInput } from '../../core/tasks';
import type { TasksRepo } from '../db/tasksRepo';

function requireId(id: unknown): string {
  if (typeof id !== 'string' || !id) throw new Error('Invalid task id');
  return id;
}

function requireInput(input: unknown) {
  const parsed = parseTaskInput(input);
  if (!parsed) throw new Error('Invalid task');
  return parsed;
}

/** Registers tasks:* handlers. `onChange` runs after every write (re-plans notifications). */
export function registerTasksIpc(repo: TasksRepo, onChange: () => void): void {
  const write =
    <A extends unknown[], R>(fn: (...args: A) => R) =>
    (...args: A): R => {
      const result = fn(...args);
      onChange();
      return result;
    };

  ipcMain.handle('tasks:list', () => repo.list());
  ipcMain.handle(
    'tasks:create',
    write((_e: unknown, input: unknown) => repo.create(requireInput(input))),
  );
  ipcMain.handle(
    'tasks:update',
    write((_e: unknown, id: unknown, input: unknown) =>
      repo.update(requireId(id), requireInput(input)),
    ),
  );
  ipcMain.handle(
    'tasks:complete',
    write((_e: unknown, id: unknown) => repo.complete(requireId(id))),
  );
  ipcMain.handle(
    'tasks:uncomplete',
    write((_e: unknown, id: unknown) => repo.uncomplete(requireId(id))),
  );
  ipcMain.handle(
    'tasks:delete',
    write((_e: unknown, id: unknown) => repo.remove(requireId(id))),
  );
}

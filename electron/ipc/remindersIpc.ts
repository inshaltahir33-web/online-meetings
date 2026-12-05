import { ipcMain } from 'electron';
import { parseReminderInput } from '../../core/reminders';
import type { RemindersRepo } from '../db/remindersRepo';

function requireId(id: unknown): string {
  if (typeof id !== 'string' || !id) throw new Error('Invalid reminder id');
  return id;
}

function requireInput(input: unknown) {
  const parsed = parseReminderInput(input);
  if (!parsed) throw new Error('Invalid reminder');
  return parsed;
}

/** Registers reminders:* handlers. `onChange` runs after every write (re-plans notifications). */
export function registerRemindersIpc(repo: RemindersRepo, onChange: () => void): void {
  const write =
    <A extends unknown[], R>(fn: (...args: A) => R) =>
    (...args: A): R => {
      const result = fn(...args);
      onChange();
      return result;
    };

  ipcMain.handle('reminders:list', () => repo.list());
  ipcMain.handle(
    'reminders:create',
    write((_e: unknown, input: unknown) => repo.create(requireInput(input))),
  );
  ipcMain.handle(
    'reminders:update',
    write((_e: unknown, id: unknown, input: unknown) =>
      repo.update(requireId(id), requireInput(input)),
    ),
  );
  ipcMain.handle(
    'reminders:set-enabled',
    write((_e: unknown, id: unknown, enabled: unknown) => {
      if (typeof enabled !== 'boolean') throw new Error('Invalid enabled flag');
      return repo.setEnabled(requireId(id), enabled);
    }),
  );
  ipcMain.handle(
    'reminders:delete',
    write((_e: unknown, id: unknown) => repo.remove(requireId(id))),
  );
}

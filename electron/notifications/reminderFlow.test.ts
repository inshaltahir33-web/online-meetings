import Database from 'better-sqlite3';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReminderInput } from '../../core/reminders';
import {
  createRemindersRepo,
  migrateReminders,
  type RemindersRepo,
} from '../db/remindersRepo';
import { NotificationScheduler } from './scheduler';

const at = (d: number, h: number, m = 0) => new Date(2026, 11, d, h, m).getTime();
const input = (overrides: Partial<ReminderInput> = {}): ReminderInput => ({
  title: 'Stretch',
  fireAt: at(9, 10),
  repeat: 'never',
  alertOffsetMin: 0,
  snoozeMin: 5,
  notes: '',
  ...overrides,
});

let db: Database.Database;
let repo: RemindersRepo;
let scheduler: NotificationScheduler | null;
let toasts: number[];

/** Starts the app: catch up, then run the scheduler like main.ts does. */
function startApp(): void {
  repo = createRemindersRepo(db, { now: Date.now, newId: () => 'r1' });
  repo.catchUp();
  scheduler = new NotificationScheduler((item) => {
    toasts.push(Date.now());
    repo.markFired(item.key.slice('reminder:'.length));
  });
  scheduler.addSource(repo.scheduled);
}

/** Creating through IPC refreshes the scheduler. */
function create(reminderInput: ReminderInput) {
  const created = repo.create(reminderInput);
  scheduler?.refresh();
  return created;
}

const quit = () => {
  scheduler?.stop();
  scheduler = null;
};
const advanceTo = (time: number) => vi.advanceTimersByTime(time - Date.now());

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(at(9, 9, 50));
  db = new Database(':memory:');
  migrateReminders(db);
  toasts = [];
  startApp();
});
afterEach(() => {
  quit();
  vi.useRealTimers();
});

describe('reminder scheduling over time', () => {
  it('fires once and stays quiet when the toast is ignored', () => {
    create(input());
    advanceTo(at(9, 10));
    advanceTo(at(9, 14));
    expect(toasts).toEqual([at(9, 10)]);
  });

  it('snooze fires again exactly once after the snooze time', () => {
    const { id } = create(input());
    advanceTo(at(9, 10));
    repo.snooze(id);
    scheduler?.refresh();
    advanceTo(at(9, 10, 4));
    expect(toasts).toHaveLength(1);
    advanceTo(at(9, 10, 5));
    expect(toasts).toEqual([at(9, 10), at(9, 10, 5)]);
    advanceTo(at(9, 11));
    expect(toasts).toHaveLength(2);
    expect(repo.get(id)?.snoozedUntil).toBeNull();
  });

  it('snoozing twice fires after each snooze', () => {
    const { id } = create(input());
    advanceTo(at(9, 10));
    repo.snooze(id);
    scheduler?.refresh();
    advanceTo(at(9, 10, 5));
    repo.snooze(id);
    scheduler?.refresh();
    advanceTo(at(9, 10, 10));
    expect(toasts).toEqual([at(9, 10), at(9, 10, 5), at(9, 10, 10)]);
  });

  it('done on a one-off stops it for good', () => {
    const { id } = create(input());
    advanceTo(at(9, 10));
    repo.dismiss(id);
    scheduler?.refresh();
    advanceTo(at(9, 12));
    expect(toasts).toHaveLength(1);
    expect(repo.get(id)?.snoozedUntil).toBeNull();
  });

  it('done while snoozed cancels the snooze', () => {
    const { id } = create(input());
    advanceTo(at(9, 10));
    repo.snooze(id);
    repo.dismiss(id);
    scheduler?.refresh();
    advanceTo(at(9, 12));
    expect(toasts).toHaveLength(1);
  });

  it('a daily repeat fires once per day across midnight', () => {
    create(input({ repeat: 'daily', fireAt: at(9, 23, 55) }));
    advanceTo(at(10, 0, 30));
    expect(toasts).toEqual([at(9, 23, 55)]);
    advanceTo(at(11, 0, 30));
    expect(toasts).toEqual([at(9, 23, 55), at(10, 23, 55)]);
  });

  it('does not re-fire after an app restart', () => {
    create(input());
    advanceTo(at(9, 10));
    quit();
    advanceTo(at(9, 10, 1));
    startApp();
    advanceTo(at(9, 12));
    expect(toasts).toHaveLength(1);
  });

  it('a snooze set before a restart still fires once afterwards', () => {
    const { id } = create(input());
    advanceTo(at(9, 10));
    repo.snooze(id);
    quit();
    advanceTo(at(9, 10, 2));
    startApp();
    advanceTo(at(9, 10, 5));
    advanceTo(at(9, 12));
    expect(toasts).toEqual([at(9, 10), at(9, 10, 5)]);
  });

  it('a daily repeat resumes the next day after a restart', () => {
    create(input({ repeat: 'daily' }));
    advanceTo(at(9, 10));
    quit();
    advanceTo(at(9, 18));
    startApp();
    advanceTo(at(10, 10, 1));
    expect(toasts).toEqual([at(9, 10), at(10, 10)]);
  });
});

import Database from 'better-sqlite3';
import { beforeEach, describe, expect, it } from 'vitest';
import type { ReminderInput } from '../../core/reminders';
import { createRemindersRepo, migrateReminders, type RemindersRepo } from './remindersRepo';

const at = (d: number, h = 9) => new Date(2026, 11, d, h, 0).getTime();
const input = (overrides: Partial<ReminderInput> = {}): ReminderInput => ({
  title: 'Shopping',
  fireAt: at(9, 22),
  repeat: 'never',
  alertOffsetMin: 0,
  snoozeMin: 10,
  notes: 'Go',
  ...overrides,
});

let repo: RemindersRepo;
let clock: number;
let nextId: number;

beforeEach(() => {
  const db = new Database(':memory:');
  migrateReminders(db);
  clock = at(9, 12);
  nextId = 0;
  repo = createRemindersRepo(db, { now: () => clock, newId: () => `r${++nextId}` });
});

describe('reminders repository', () => {
  it('creates and lists reminders ordered by time', () => {
    repo.create(input({ title: 'B', fireAt: at(12) }));
    const a = repo.create(input({ title: 'A', fireAt: at(10) }));
    expect(a).toMatchObject({
      id: 'r2',
      title: 'A',
      fireAt: at(10),
      repeat: 'never',
      snoozeMin: 10,
      enabled: true,
      snoozedUntil: null,
      anchorDay: 10,
      createdAt: clock,
    });
    expect(repo.list().map((r) => r.title)).toEqual(['A', 'B']);
  });

  it('updates fields and clears a snooze', () => {
    const r = repo.create(input());
    repo.snooze(r.id);
    const updated = repo.update(r.id, input({ title: 'New', repeat: 'daily', snoozeMin: 15 }));
    expect(updated).toMatchObject({
      title: 'New',
      repeat: 'daily',
      snoozeMin: 15,
      snoozedUntil: null,
    });
    expect(repo.update('nope', input())).toBeNull();
  });

  it('enables, disables and deletes', () => {
    const r = repo.create(input());
    expect(repo.setEnabled(r.id, false)?.enabled).toBe(false);
    expect(repo.remove(r.id)).toBe(true);
    expect(repo.remove(r.id)).toBe(false);
    expect(repo.get(r.id)).toBeNull();
  });

  it("snoozes by the reminder's own length, from now", () => {
    const r = repo.create(input({ snoozeMin: 15 }));
    expect(repo.snooze(r.id)?.snoozedUntil).toBe(clock + 15 * 60_000);
    expect(repo.dismiss(r.id)?.snoozedUntil).toBeNull();
  });

  it('schedules enabled reminders at the alert time (offset, then snooze)', () => {
    const r = repo.create(input({ alertOffsetMin: 10 }));
    repo.create(input({ title: 'Off' }));
    repo.setEnabled('r2', false);
    expect(repo.scheduled()).toEqual([
      { key: 'reminder:r1', at: at(9, 22) - 600_000, title: 'Shopping', body: 'Go' },
    ]);
    repo.snooze(r.id);
    expect(repo.scheduled()[0]?.at).toBe(clock + 600_000);
  });

  it('moves a repeating reminder to its next time once fired', () => {
    const r = repo.create(input({ repeat: 'daily' }));
    expect(repo.markFired(r.id)?.fireAt).toBe(at(10, 22));
  });

  it('after a snoozed alert fires, only clears the snooze', () => {
    const r = repo.create(input({ repeat: 'daily' }));
    repo.markFired(r.id);
    repo.snooze(r.id);
    const after = repo.markFired(r.id);
    expect(after?.fireAt).toBe(at(10, 22));
    expect(after?.snoozedUntil).toBeNull();
  });

  it('leaves a non-repeating reminder in place when fired', () => {
    const r = repo.create(input());
    expect(repo.markFired(r.id)?.fireAt).toBe(at(9, 22));
  });

  it('catches repeating reminders up after the app was closed', () => {
    repo.create(input({ repeat: 'daily', fireAt: at(2, 22) }));
    repo.create(input({ title: 'once', fireAt: at(2, 22) }));
    repo.catchUp();
    expect(repo.list().map((r) => r.fireAt)).toEqual([at(2, 22), at(9, 22)]);
  });

  it('keeps a monthly 31st through February', () => {
    const r = repo.create(input({ repeat: 'monthly', fireAt: new Date(2027, 0, 31, 9).getTime() }));
    expect(repo.markFired(r.id)?.fireAt).toBe(new Date(2027, 1, 28, 9).getTime());
    clock = new Date(2027, 1, 28, 10).getTime();
    expect(repo.markFired(r.id)?.fireAt).toBe(new Date(2027, 2, 31, 9).getTime());
  });
});

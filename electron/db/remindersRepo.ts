import type Database from 'better-sqlite3';
import {
  applyDone,
  applySnooze,
  fireOccurrence,
  nextAlertAt,
} from '../../core/reminderState';
import {
  rollForward,
  type Reminder,
  type ReminderInput,
  type Repeat,
} from '../../core/reminders';
import type { ScheduledItem } from '../../core/schedule';

interface ReminderRow {
  id: string;
  title: string;
  fire_at: number;
  repeat: string;
  alert_offset_min: number;
  snooze_min: number;
  notes: string | null;
  enabled: number;
  snoozed_until: number | null;
  last_fired_at: number | null;
  anchor_day: number;
  created_at: number;
}

export interface RemindersRepo {
  list: () => Reminder[];
  get: (id: string) => Reminder | null;
  create: (input: ReminderInput) => Reminder;
  update: (id: string, input: ReminderInput) => Reminder | null;
  setEnabled: (id: string, enabled: boolean) => Reminder | null;
  remove: (id: string) => boolean;
  /** Postpones the alert by the reminder's own snooze length. */
  snooze: (id: string) => Reminder | null;
  /** The alert fired: records the occurrence; a snoozed one only clears the snooze, a repeat moves on. */
  markFired: (id: string) => Reminder | null;
  /** Done on the toast: drops any snooze and finishes this occurrence. */
  dismiss: (id: string) => Reminder | null;
  /** Moves repeating reminders whose time has passed to their next occurrence (e.g. after the app was closed). */
  catchUp: () => void;
  /** Enabled reminders with their next alert time, for the notification scheduler. */
  scheduled: () => ScheduledItem[];
}

/** Schema from docs/spec/08-data-model.md, plus snooze_min, snoozed_until, last_fired_at and anchor_day. */
export function migrateReminders(db: Database.Database): void {
  db.exec(`CREATE TABLE IF NOT EXISTS reminders (
    id TEXT PRIMARY KEY, title TEXT NOT NULL, fire_at INTEGER, repeat TEXT DEFAULT 'never',
    alert_offset_min INTEGER DEFAULT 0, notes TEXT, enabled INTEGER DEFAULT 1, created_at INTEGER,
    snooze_min INTEGER DEFAULT 10, snoozed_until INTEGER, anchor_day INTEGER, last_fired_at INTEGER)`);
  const columns = db.prepare<[], { name: string }>('PRAGMA table_info(reminders)').all();
  if (!columns.some((c) => c.name === 'last_fired_at')) {
    db.exec('ALTER TABLE reminders ADD COLUMN last_fired_at INTEGER');
  }
}

function toReminder(row: ReminderRow): Reminder {
  return {
    id: row.id,
    title: row.title,
    fireAt: row.fire_at,
    repeat: row.repeat as Repeat,
    alertOffsetMin: row.alert_offset_min,
    snoozeMin: row.snooze_min,
    notes: row.notes ?? '',
    enabled: row.enabled === 1,
    snoozedUntil: row.snoozed_until,
    lastFiredAt: row.last_fired_at,
    anchorDay: row.anchor_day,
    createdAt: row.created_at,
  };
}

export function createRemindersRepo(
  db: Database.Database,
  deps: { now: () => number; newId: () => string },
): RemindersRepo {
  const getStmt = db.prepare<[string], ReminderRow>('SELECT * FROM reminders WHERE id = ?');
  const get = (id: string) => {
    const row = getStmt.get(id);
    return row ? toReminder(row) : null;
  };
  const changed = (result: Database.RunResult, id: string) => (result.changes ? get(id) : null);
  const setFireAt = (id: string, fireAt: number) =>
    db
      .prepare('UPDATE reminders SET fire_at = ?, snoozed_until = NULL WHERE id = ?')
      .run(fireAt, id);
  /** Applies a state-machine step and persists the fields it can change. */
  const transition = (id: string, step: (r: Reminder) => Reminder) => {
    const reminder = get(id);
    if (!reminder) return null;
    const next = step(reminder);
    db.prepare(
      'UPDATE reminders SET fire_at = ?, snoozed_until = ?, last_fired_at = ? WHERE id = ?',
    ).run(next.fireAt, next.snoozedUntil, next.lastFiredAt, id);
    return get(id);
  };
  const list = () =>
    db
      .prepare<[], ReminderRow>('SELECT * FROM reminders ORDER BY fire_at, rowid')
      .all()
      .map(toReminder);

  return {
    list,
    get,
    create: (input) => {
      const id = deps.newId();
      db.prepare(
        `INSERT INTO reminders (id, title, fire_at, repeat, alert_offset_min, snooze_min, notes, enabled,
           snoozed_until, anchor_day, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, 1, NULL, ?, ?)`,
      ).run(
        id,
        input.title,
        input.fireAt,
        input.repeat,
        input.alertOffsetMin,
        input.snoozeMin,
        input.notes,
        new Date(input.fireAt).getDate(),
        deps.now(),
      );
      const created = get(id);
      if (!created) throw new Error('Reminder insert failed');
      return created;
    },
    update: (id, input) =>
      changed(
        db
          .prepare(
            `UPDATE reminders SET title = ?, fire_at = ?, repeat = ?, alert_offset_min = ?, snooze_min = ?,
               notes = ?, snoozed_until = NULL, anchor_day = ? WHERE id = ?`,
          )
          .run(
            input.title,
            input.fireAt,
            input.repeat,
            input.alertOffsetMin,
            input.snoozeMin,
            input.notes,
            new Date(input.fireAt).getDate(),
            id,
          ),
        id,
      ),
    setEnabled: (id, enabled) =>
      changed(
        db.prepare('UPDATE reminders SET enabled = ? WHERE id = ?').run(enabled ? 1 : 0, id),
        id,
      ),
    remove: (id) => db.prepare('DELETE FROM reminders WHERE id = ?').run(id).changes > 0,
    snooze: (id) => transition(id, (r) => applySnooze(r, deps.now())),
    markFired: (id) => transition(id, (r) => fireOccurrence(r, deps.now())),
    dismiss: (id) => transition(id, applyDone),
    catchUp: () => {
      const now = deps.now();
      for (const r of list()) {
        const rolled = rollForward(r, now);
        if (rolled !== r.fireAt) setFireAt(r.id, rolled);
      }
    },
    scheduled: () =>
      list().flatMap((r) => {
        const at = nextAlertAt(r);
        return at === null ? [] : [{ key: `reminder:${r.id}`, at, title: r.title, body: r.notes }];
      }),
  };
}

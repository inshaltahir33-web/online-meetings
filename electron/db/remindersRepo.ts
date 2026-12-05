import type Database from 'better-sqlite3';
import {
  alertAt,
  nextFireAt,
  rollForward,
  snoozeUntil,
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
  /** The alert fired: a snoozed reminder is cleared, a repeating one moves to its next occurrence. */
  markFired: (id: string) => Reminder | null;
  /** Done on the toast: drops any snooze. */
  dismiss: (id: string) => Reminder | null;
  /** Moves repeating reminders whose time has passed to their next occurrence (e.g. after the app was closed). */
  catchUp: () => void;
  /** Enabled reminders with their next alert time, for the notification scheduler. */
  scheduled: () => ScheduledItem[];
}

/** Schema from docs/spec/08-data-model.md, plus snooze_min, snoozed_until and anchor_day. */
export function migrateReminders(db: Database.Database): void {
  db.exec(`CREATE TABLE IF NOT EXISTS reminders (
    id TEXT PRIMARY KEY, title TEXT NOT NULL, fire_at INTEGER, repeat TEXT DEFAULT 'never',
    alert_offset_min INTEGER DEFAULT 0, notes TEXT, enabled INTEGER DEFAULT 1, created_at INTEGER,
    snooze_min INTEGER DEFAULT 10, snoozed_until INTEGER, anchor_day INTEGER)`);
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
    snooze: (id) => {
      const reminder = get(id);
      if (!reminder) return null;
      return changed(
        db
          .prepare('UPDATE reminders SET snoozed_until = ? WHERE id = ?')
          .run(snoozeUntil(deps.now(), reminder.snoozeMin), id),
        id,
      );
    },
    markFired: (id) => {
      const reminder = get(id);
      if (!reminder) return null;
      if (reminder.snoozedUntil !== null) {
        return changed(
          db.prepare('UPDATE reminders SET snoozed_until = NULL WHERE id = ?').run(id),
          id,
        );
      }
      const next = nextFireAt(reminder.fireAt, reminder.repeat, reminder.anchorDay);
      if (next !== null) setFireAt(id, rollForward({ ...reminder, fireAt: next }, deps.now()));
      return get(id);
    },
    dismiss: (id) =>
      changed(db.prepare('UPDATE reminders SET snoozed_until = NULL WHERE id = ?').run(id), id),
    catchUp: () => {
      const now = deps.now();
      for (const r of list()) {
        const rolled = rollForward(r, now);
        if (rolled !== r.fireAt) setFireAt(r.id, rolled);
      }
    },
    scheduled: () =>
      list()
        .filter((r) => r.enabled)
        .map((r) => ({ key: `reminder:${r.id}`, at: alertAt(r), title: r.title, body: r.notes })),
  };
}

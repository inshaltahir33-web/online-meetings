/** Reminder business logic. Stored times are epoch ms; wall-clock arithmetic uses the local time zone. */

import { formatTaskTime, nextFullHour, resolveDueAt, todayIso } from './tasks';

export const REPEATS = ['never', 'daily', 'weekdays', 'weekly', 'monthly'] as const;
export type Repeat = (typeof REPEATS)[number];

/** Minutes before the event time that the alert fires. 0 = at time. */
export const ALERT_OFFSETS = [0, 5, 10, 15, 30] as const;
export const SNOOZE_OPTIONS = [5, 10, 15, 30] as const;
export const DEFAULT_SNOOZE_MIN = 10;

export interface Reminder {
  id: string;
  title: string;
  /** The event time (the date and time the user picked). */
  fireAt: number;
  repeat: Repeat;
  alertOffsetMin: number;
  snoozeMin: number;
  notes: string;
  enabled: boolean;
  /** When set, the alert is postponed to this time. */
  snoozedUntil: number | null;
  /** Alert time of the last occurrence that fired; that occurrence never fires again. */
  lastFiredAt: number | null;
  /** Day of month a monthly repeat aims for (31 stays 31 after a short month). */
  anchorDay: number;
  createdAt: number;
}

/** What the renderer sends to create or update a reminder. */
export interface ReminderInput {
  title: string;
  fireAt: number;
  repeat: Repeat;
  alertOffsetMin: number;
  snoozeMin: number;
  notes: string;
}

export interface ReminderGroup {
  label: 'Upcoming' | 'Past';
  reminders: Reminder[];
}

function daysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

function withDay(d: Date, year: number, month: number, day: number): number {
  return new Date(year, month, day, d.getHours(), d.getMinutes()).getTime();
}

/**
 * The occurrence after `fireAt` for a repeat, or null for "never".
 * Monthly aims for `anchorDay` and clamps to the month's last day.
 */
export function nextFireAt(
  fireAt: number,
  repeat: Repeat,
  anchorDay: number = new Date(fireAt).getDate(),
): number | null {
  const d = new Date(fireAt);
  switch (repeat) {
    case 'never':
      return null;
    case 'daily':
      return withDay(d, d.getFullYear(), d.getMonth(), d.getDate() + 1);
    case 'weekly':
      return withDay(d, d.getFullYear(), d.getMonth(), d.getDate() + 7);
    case 'weekdays': {
      let step = 1;
      while (
        [0, 6].includes(new Date(d.getFullYear(), d.getMonth(), d.getDate() + step).getDay())
      ) {
        step++;
      }
      return withDay(d, d.getFullYear(), d.getMonth(), d.getDate() + step);
    }
    case 'monthly': {
      const first = new Date(d.getFullYear(), d.getMonth() + 1, 1);
      const day = Math.min(anchorDay, daysInMonth(first.getFullYear(), first.getMonth()));
      return withDay(d, first.getFullYear(), first.getMonth(), day);
    }
  }
}

/** The event time moved forward past `now` for repeating reminders; unchanged otherwise. */
export function rollForward(reminder: Reminder, now: number): number {
  let at = reminder.fireAt;
  if (reminder.repeat === 'never') return at;
  while (at <= now) {
    const next = nextFireAt(at, reminder.repeat, reminder.anchorDay);
    if (next === null || next <= at) break;
    at = next;
  }
  return at;
}

/** The time a reminder is next due in the list: its snooze time while snoozed, else its event time. */
const listTime = (r: Reminder) => r.snoozedUntil ?? r.fireAt;

/**
 * Upcoming (soonest first) and Past (most recent first); empty groups are left out.
 * A snoozed reminder stays in Upcoming for as long as snoozedUntil is set.
 */
export function groupReminders(reminders: readonly Reminder[], now: number): ReminderGroup[] {
  const upcoming: Reminder[] = [];
  const past: Reminder[] = [];
  for (const r of reminders) {
    const isUpcoming = r.snoozedUntil !== null || r.fireAt > now;
    (isUpcoming ? upcoming : past).push(r);
  }
  upcoming.sort((a, b) => listTime(a) - listTime(b));
  past.sort((a, b) => b.fireAt - a.fireAt);
  const groups: ReminderGroup[] = [];
  if (upcoming.length) groups.push({ label: 'Upcoming', reminders: upcoming });
  if (past.length) groups.push({ label: 'Past', reminders: past });
  return groups;
}

/** Card chip text while a reminder is snoozed; null otherwise. */
export function snoozedUntilLabel(r: Reminder): string | null {
  return r.snoozedUntil === null ? null : `Snoozed until ${formatTaskTime(r.snoozedUntil)}`;
}

const LINK = /https?:\/\/[^\s<>"']+/gi;
const MEETING_HOST =
  /^(meet\.google\.com|([a-z0-9-]+\.)*zoom\.us|teams\.microsoft\.com|teams\.live.com)$/i;

/** The first Meet / Zoom / Teams link in the notes, or null. */
export function detectMeetingLink(notes: string): string | null {
  for (const match of notes.matchAll(LINK)) {
    const url = match[0].replace(/[).,;:!?\]]+$/, '');
    try {
      if (MEETING_HOST.test(new URL(url).hostname)) return url;
    } catch {
      // Not a parsable URL: skip it.
    }
  }
  return null;
}

/** Checks a ReminderInput that came over IPC. */
export function parseReminderInput(value: unknown): ReminderInput | null {
  if (typeof value !== 'object' || value === null) return null;
  const v = value as Record<string, unknown>;
  const { title, fireAt, repeat, alertOffsetMin, snoozeMin, notes } = v;
  if (typeof title !== 'string' || !title.trim()) return null;
  if (typeof notes !== 'string') return null;
  if (typeof fireAt !== 'number' || !Number.isFinite(fireAt)) return null;
  if (!REPEATS.includes(repeat as Repeat)) return null;
  if (!ALERT_OFFSETS.includes(alertOffsetMin as (typeof ALERT_OFFSETS)[number])) return null;
  if (!SNOOZE_OPTIONS.includes(snoozeMin as (typeof SNOOZE_OPTIONS)[number])) return null;
  return {
    title: title.trim(),
    fireAt,
    repeat: repeat as Repeat,
    alertOffsetMin: alertOffsetMin as number,
    snoozeMin: snoozeMin as number,
    notes: notes.trim(),
  };
}

/** The New Reminder sheet's fields. Date is "yyyy-mm-dd", time "HH:mm", both local. */
export interface ReminderDraft {
  title: string;
  date: string;
  time: string;
  repeat: Repeat;
  alertOffsetMin: number;
  snoozeMin: number;
  notes: string;
}

export function emptyDraft(now: Date): ReminderDraft {
  return {
    title: '',
    date: todayIso(now),
    time: nextFullHour(now),
    repeat: 'never',
    alertOffsetMin: 0,
    snoozeMin: DEFAULT_SNOOZE_MIN,
    notes: '',
  };
}

const pad = (n: number) => String(n).padStart(2, '0');

export function draftFromReminder(reminder: Reminder): ReminderDraft {
  const d = new Date(reminder.fireAt);
  return {
    title: reminder.title,
    date: todayIso(d),
    time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
    repeat: reminder.repeat,
    alertOffsetMin: reminder.alertOffsetMin,
    snoozeMin: reminder.snoozeMin,
    notes: reminder.notes,
  };
}

export function validateReminderDraft(
  draft: ReminderDraft,
  now: Date,
): { ok: true; input: ReminderInput } | { ok: false; error: string } {
  const title = draft.title.trim();
  if (!title) return { ok: false, error: 'Enter a reminder title.' };
  if (!draft.date) return { ok: false, error: 'Pick a date.' };
  if (!draft.time) return { ok: false, error: 'Pick a time.' };
  const fireAt = resolveDueAt(draft.date, draft.time, now);
  if (fireAt === null) return { ok: false, error: 'Pick a date and time.' };
  return {
    ok: true,
    input: {
      title,
      fireAt,
      repeat: draft.repeat,
      alertOffsetMin: draft.alertOffsetMin,
      snoozeMin: draft.snoozeMin,
      notes: draft.notes.trim(),
    },
  };
}

export const REPEAT_LABELS: Record<Repeat, string> = {
  never: 'Never',
  daily: 'Daily',
  weekdays: 'Weekdays',
  weekly: 'Weekly',
  monthly: 'Monthly',
};

export const alertOffsetLabel = (min: number) => (min === 0 ? 'At time' : `${min} min before`);
export const snoozeLabel = (min: number) => `${min} min`;

/** To do business logic. Dates in drafts are "yyyy-mm-dd", times "HH:mm", both local; stored times are epoch ms. */

export interface Task {
  id: string;
  title: string;
  dueAt: number | null;
  notes: string;
  completed: boolean;
  completedAt: number | null;
  createdAt: number;
}

/** What the renderer sends to create or update a task. */
export interface TaskInput {
  title: string;
  dueAt: number | null;
  notes: string;
}

/** The New Task sheet's fields. */
export interface TaskDraft {
  title: string;
  date: string;
  time: string;
  notes: string;
}

export interface TaskGroup {
  label: string;
  tasks: Task[];
}

/** Time used when a date is picked but the time is cleared. */
const DATE_ONLY_TIME = '09:00';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const pad = (n: number) => String(n).padStart(2, '0');

function isoDate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function hhmm(d: Date): string {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function dayStart(d: Date): number {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

function addDays(d: Date, days: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days);
}

/** Default for Add Time: the next full hour, as "HH:mm". */
export function nextFullHour(now: Date): string {
  return `${pad((now.getHours() + 1) % 24)}:00`;
}

/** "2026-03-04" → "04/03/2026". */
export function formatDdMmYyyy(iso: string): string {
  const [y, m, d] = iso.split('-');
  return y && m && d ? `${d}/${m}/${y}` : '';
}

/** "4/3/2026" → "2026-03-04", or null if it is not a real date. */
export function parseDdMmYyyy(text: string): string | null {
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text.trim());
  if (!match) return null;
  const [day, month, year] = match.slice(1).map(Number) as [number, number, number];
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return null;
  }
  return isoDate(date);
}

/** "14 Dec 2026". */
export function formatChipDate(ms: number): string {
  const d = new Date(ms);
  return `${d.getDate()} ${MONTHS[d.getMonth()] ?? ''} ${d.getFullYear()}`;
}

/** "20:00" → "8:00 PM", or "08:00 PM" when padded. */
export function formatTime12(time: string, padHour = false): string {
  const [h, m] = time.split(':').map(Number);
  if (h === undefined || m === undefined || Number.isNaN(h) || Number.isNaN(m)) return '';
  const hour = h % 12 || 12;
  return `${padHour ? pad(hour) : hour}:${pad(m)} ${h < 12 ? 'AM' : 'PM'}`;
}

export function formatTaskTime(ms: number): string {
  return formatTime12(hhmm(new Date(ms)), true);
}

function atTime(date: Date, time: string): Date {
  const [h = 0, m = 0] = time.split(':').map(Number);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), h, m);
}

/**
 * Due time for a date and time. No date: the next time the clock shows `time`.
 * No time: 09:00 on that date. Neither: no due time.
 */
export function resolveDueAt(date: string, time: string, now: Date): number | null {
  if (!date && !time) return null;
  if (!date) {
    const today = atTime(now, time);
    return today.getTime() > now.getTime()
      ? today.getTime()
      : atTime(addDays(now, 1), time).getTime();
  }
  const [y = 0, m = 1, d = 1] = date.split('-').map(Number);
  return atTime(new Date(y, m - 1, d), time || DATE_ONLY_TIME).getTime();
}

export function validateDraft(
  draft: TaskDraft,
  now: Date,
): { ok: true; input: TaskInput } | { ok: false; error: string } {
  const title = draft.title.trim();
  if (!title) return { ok: false, error: 'Enter a task title.' };
  return {
    ok: true,
    input: { title, dueAt: resolveDueAt(draft.date, draft.time, now), notes: draft.notes.trim() },
  };
}

export function draftFromTask(task: Task): TaskDraft {
  const due = task.dueAt === null ? null : new Date(task.dueAt);
  return {
    title: task.title,
    date: due ? isoDate(due) : '',
    time: due ? hhmm(due) : '',
    notes: task.notes,
  };
}

/** Checks a TaskInput that came over IPC. */
export function parseTaskInput(value: unknown): TaskInput | null {
  if (typeof value !== 'object' || value === null) return null;
  const { title, dueAt, notes } = value as Record<string, unknown>;
  if (typeof title !== 'string' || !title.trim()) return null;
  if (typeof notes !== 'string') return null;
  if (dueAt !== null && (typeof dueAt !== 'number' || !Number.isFinite(dueAt))) return null;
  return { title: title.trim(), dueAt, notes: notes.trim() };
}

/** By due time, undated last, ties by creation time. */
export function sortByDue(tasks: readonly Task[]): Task[] {
  return [...tasks].sort((a, b) => {
    if (a.dueAt !== b.dueAt) {
      if (a.dueAt === null) return 1;
      if (b.dueAt === null) return -1;
      return a.dueAt - b.dueAt;
    }
    return a.createdAt - b.createdAt;
  });
}

function groupLabel(dueAt: number | null, now: Date): string {
  if (dueAt === null) return 'No date';
  const day = dayStart(new Date(dueAt));
  if (day === dayStart(now)) return 'Today';
  if (day === dayStart(addDays(now, 1))) return 'Tomorrow';
  return formatChipDate(dueAt);
}

/** Sorted tasks split into Today / Tomorrow / "14 Dec 2026" / No date groups. */
export function groupTasks(tasks: readonly Task[], now: Date): TaskGroup[] {
  const groups: TaskGroup[] = [];
  for (const task of sortByDue(tasks)) {
    const label = groupLabel(task.dueAt, now);
    const last = groups.at(-1);
    if (last?.label === label) last.tasks.push(task);
    else groups.push({ label, tasks: [task] });
  }
  return groups;
}

export interface Time12 {
  /** 1–12. */
  hour: number;
  /** 0–59. */
  minute: number;
  pm: boolean;
}

/** "22:05" → { hour: 10, minute: 5, pm: true }, or null if not a valid "HH:mm". */
export function splitTime(time: string): Time12 | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time);
  if (!match) return null;
  const h = Number(match[1]);
  const minute = Number(match[2]);
  if (h > 23 || minute > 59) return null;
  return { hour: h % 12 || 12, minute, pm: h >= 12 };
}

/** { hour: 10, minute: 5, pm: true } → "22:05". */
export function joinTime({ hour, minute, pm }: Time12): string {
  return `${pad((hour % 12) + (pm ? 12 : 0))}:${pad(minute)}`;
}

/** Typed time → "HH:mm". Accepts "10:00 PM", "10pm", "10:30p", "7:05 am" and 24h "22:00". */
export function parseTimeText(text: string): string | null {
  const match = /^(\d{1,2})(?::(\d{2}))?\s*([ap])?\.?m?\.?$/i.exec(text.trim());
  if (!match) return null;
  const h = Number(match[1]);
  const minute = Number(match[2] ?? '0');
  const suffix = match[3]?.toLowerCase();
  if (minute > 59) return null;
  if (suffix) {
    if (h < 1 || h > 12) return null;
    return joinTime({ hour: h, minute, pm: suffix === 'p' });
  }
  // No AM/PM: a bare hour is ambiguous, so "HH:mm" is required and read as 24h.
  if (match[2] === undefined || h > 23) return null;
  return `${pad(h)}:${pad(minute)}`;
}

/** Moves a "yyyy-mm-dd" date by whole days, e.g. for arrow keys in the calendar. */
export function shiftIsoDate(iso: string, days: number): string {
  const [y = 0, m = 1, d = 1] = iso.split('-').map(Number);
  return isoDate(new Date(y, m - 1, d + days));
}

/** Today as "yyyy-mm-dd". */
export function todayIso(now: Date): string {
  return isoDate(now);
}

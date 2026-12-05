/** "What is due next" logic for the notification scheduler (tasks now, reminders next). Times are epoch ms. */

export interface ScheduledItem {
  /** Unique across all sources, e.g. "task:<id>". */
  key: string;
  at: number;
  title: string;
  body: string;
}

/** Largest delay setTimeout accepts; longer waits simply re-check when it fires. */
export const MAX_TIMER_MS = 2 ** 31 - 1;

/** Items with after < at <= upTo, oldest first. */
export function dueBetween(items: readonly ScheduledItem[], after: number, upTo: number) {
  return items.filter((i) => i.at > after && i.at <= upTo).sort((a, b) => a.at - b.at);
}

/** Earliest due time strictly after `after`, or null if nothing is upcoming. */
export function nextDueAt(items: readonly ScheduledItem[], after: number): number | null {
  let next: number | null = null;
  for (const i of items) {
    if (i.at > after && (next === null || i.at < next)) next = i.at;
  }
  return next;
}

export function delayUntil(at: number, now: number): number {
  return Math.min(Math.max(at - now, 0), MAX_TIMER_MS);
}

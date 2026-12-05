/**
 * Reminder alert state machine (pure). Each occurrence fires exactly once: `lastFiredAt` stores the
 * alert time that fired, so a later tick or an app restart never fires it again.
 *
 *   waiting --fire--> fired (one-off: stays in Past; repeat: moves to the next occurrence)
 *   fired --snooze--> snoozed --fire at snoozedUntil--> fired (snooze cleared)
 *   fired / snoozed --done--> fired, snooze cleared
 *   ignored or dismissed toast = nothing more happens; it already counts as fired
 */

import { nextFireAt, type Reminder } from './reminders';

const MINUTE_MS = 60_000;

const occurrenceAlertAt = (r: Reminder) => r.fireAt - r.alertOffsetMin * MINUTE_MS;

/** When the next alert is due, or null if disabled or the current occurrence already fired. */
export function nextAlertAt(r: Reminder): number | null {
  if (!r.enabled) return null;
  if (r.snoozedUntil !== null) return r.snoozedUntil;
  const alert = occurrenceAlertAt(r);
  return r.lastFiredAt !== null && r.lastFiredAt >= alert ? null : alert;
}

/** The alert fired (or was missed): record it, and move a repeating reminder to its next occurrence. */
export function fireOccurrence(r: Reminder, now: number): Reminder {
  if (r.snoozedUntil !== null) return { ...r, snoozedUntil: null };
  const fired = { ...r, lastFiredAt: occurrenceAlertAt(r) };
  let at = nextFireAt(r.fireAt, r.repeat, r.anchorDay);
  if (at === null) return fired;
  while (at - r.alertOffsetMin * MINUTE_MS <= now) {
    const next = nextFireAt(at, r.repeat, r.anchorDay);
    if (next === null || next <= at) break;
    at = next;
  }
  return { ...fired, fireAt: at };
}

export function applySnooze(r: Reminder, now: number): Reminder {
  return { ...r, snoozedUntil: now + r.snoozeMin * MINUTE_MS };
}

/** Done: no more alerts for this occurrence (a one-off is marked fired, a repeat waits for its next). */
export function applyDone(r: Reminder): Reminder {
  const alert = occurrenceAlertAt(r);
  const lastFiredAt = r.lastFiredAt === null ? alert : Math.max(r.lastFiredAt, alert);
  return { ...r, snoozedUntil: null, lastFiredAt: r.repeat === 'never' ? lastFiredAt : r.lastFiredAt };
}

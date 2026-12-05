import { delayUntil, nextDueAt, type ScheduledItem } from '../../core/schedule';

export type ScheduleSource = () => ScheduledItem[];

/** An item added or edited to a time this recently in the past still fires (times are minute-precise). */
export const GRACE_MS = 60_000;

const stamp = (ms: number) => new Date(ms).toISOString();

/**
 * Fires `notify` for each item from its sources when its time comes. Shared by To do and Reminders.
 * Call refresh() after any change to a source's data. Items already past at start-up are skipped;
 * items saved up to a minute after their time fire at once.
 */
export class NotificationScheduler {
  private readonly sources: ScheduleSource[] = [];
  private readonly handled = new Set<string>();
  private lastChecked = Date.now();
  private started = false;
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private readonly notify: (item: ScheduledItem) => void,
    private readonly log: (message: string) => void = () => undefined,
  ) {}

  addSource(source: ScheduleSource): void {
    this.sources.push(source);
    this.refresh();
  }

  /** Fires anything now due, then sets a timer for the next item. */
  refresh(): void {
    this.clearTimer();
    const now = Date.now();
    let items = this.readItems();
    let fired = false;
    for (const item of [...items].sort((a, b) => a.at - b.at)) {
      const id = `${item.key}@${item.at}`;
      if (item.at > now || this.handled.has(id)) continue;
      this.handled.add(id);
      const stale = !this.started || (item.at <= this.lastChecked && item.at <= now - GRACE_MS);
      if (stale) continue;
      this.fire(item);
      fired = true;
    }
    // Firing may schedule follow-ups (a repeat's next time), so read again.
    if (fired) items = this.readItems();
    this.started = true;
    this.lastChecked = now;
    const next = nextDueAt(items, now);
    if (next !== null) {
      const delay = delayUntil(next, now);
      const upcoming = items.filter((i) => i.at === next).map((i) => `"${i.title}"`);
      this.log(
        `scheduler: ${items.length} pending; next ${upcoming.join(', ')} at ${stamp(next)} (in ${Math.round(delay / 1000)}s)`,
      );
      this.timer = setTimeout(() => this.refresh(), delay);
    } else {
      this.log(`scheduler: ${items.length} pending; nothing upcoming`);
    }
  }

  stop(): void {
    this.clearTimer();
    this.sources.length = 0;
  }

  private readItems(): ScheduledItem[] {
    try {
      return this.sources.flatMap((source) => source());
    } catch (error) {
      this.log(`scheduler: reading items failed: ${String(error)}`);
      return [];
    }
  }

  private fire(item: ScheduledItem): void {
    this.log(`scheduler: firing "${item.title}" (${item.key}) due ${stamp(item.at)}`);
    try {
      this.notify(item);
    } catch (error) {
      this.log(`scheduler: notify failed for ${item.key}: ${String(error)}`);
    }
  }

  private clearTimer(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }
}

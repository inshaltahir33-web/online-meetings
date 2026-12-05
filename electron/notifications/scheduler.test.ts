import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ScheduledItem } from '../../core/schedule';
import { NotificationScheduler } from './scheduler';

const item = (key: string, at: number): ScheduledItem => ({ key, at, title: key, body: '' });

describe('NotificationScheduler', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(1000);
  });
  afterEach(() => vi.useRealTimers());

  it('fires each item once at its time, from every source', () => {
    const notify = vi.fn();
    const scheduler = new NotificationScheduler(notify);
    scheduler.addSource(() => [item('a', 2000), item('past', 500)]);
    scheduler.addSource(() => [item('b', 3000)]);

    vi.advanceTimersByTime(999);
    expect(notify).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(notify.mock.calls.map(([i]) => i.key)).toEqual(['a']);
    vi.advanceTimersByTime(5000);
    expect(notify.mock.calls.map(([i]) => i.key)).toEqual(['a', 'b']);
    scheduler.stop();
  });

  it('picks up changes on refresh', () => {
    const notify = vi.fn();
    let items = [item('a', 5000)];
    const scheduler = new NotificationScheduler(notify);
    scheduler.addSource(() => items);

    items = [item('moved', 1500)];
    scheduler.refresh();
    vi.advanceTimersByTime(600);
    expect(notify.mock.calls.map(([i]) => i.key)).toEqual(['moved']);
    vi.advanceTimersByTime(10_000);
    expect(notify).toHaveBeenCalledTimes(1);
    scheduler.stop();
  });

  it('fires items that came due while the timer was late, e.g. after sleep', () => {
    const notify = vi.fn();
    const scheduler = new NotificationScheduler(notify);
    scheduler.addSource(() => [item('a', 2000), item('b', 2500)]);
    vi.setSystemTime(4000); // clock jumped without timers running
    scheduler.refresh();
    expect(notify.mock.calls.map(([i]) => i.key)).toEqual(['a', 'b']);
    scheduler.stop();
  });

  it('fires at once an item saved up to a minute after its time', () => {
    const notify = vi.fn();
    let items: ScheduledItem[] = [];
    const scheduler = new NotificationScheduler(notify);
    scheduler.addSource(() => items);
    vi.setSystemTime(100_000);
    scheduler.refresh(); // nothing yet; the user then saves two tasks whose time has passed
    items = [item('just-missed', 70_000), item('long-gone', 10_000)];
    scheduler.refresh();
    expect(notify.mock.calls.map(([i]) => i.key)).toEqual(['just-missed']);
    scheduler.refresh();
    expect(notify).toHaveBeenCalledTimes(1);
    scheduler.stop();
  });

  it('fires an item due within the next minute, once', () => {
    const notify = vi.fn();
    const scheduler = new NotificationScheduler(notify);
    scheduler.addSource(() => [item('soon', 1000 + 30_000)]);
    vi.advanceTimersByTime(29_999);
    expect(notify).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    scheduler.refresh();
    vi.advanceTimersByTime(60_000);
    expect(notify).toHaveBeenCalledTimes(1);
    scheduler.stop();
  });

  it('logs scheduling, firing and notify errors, and keeps going', () => {
    const log = vi.fn();
    const notify = vi.fn(() => {
      throw new Error('boom');
    });
    const scheduler = new NotificationScheduler(notify, log);
    scheduler.addSource(() => [item('a', 2000), item('b', 3000)]);
    vi.advanceTimersByTime(5000);
    const lines = log.mock.calls.map(([m]) => String(m));
    expect(lines.some((l) => l.includes('next "a"'))).toBe(true);
    expect(lines.filter((l) => l.includes('firing'))).toHaveLength(2);
    expect(lines.filter((l) => l.includes('notify failed'))).toHaveLength(2);
    scheduler.stop();
  });

  it('stops firing after stop', () => {
    const notify = vi.fn();
    const scheduler = new NotificationScheduler(notify);
    scheduler.addSource(() => [item('a', 2000)]);
    scheduler.stop();
    vi.advanceTimersByTime(5000);
    expect(notify).not.toHaveBeenCalled();
  });
});

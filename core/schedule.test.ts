import { describe, expect, it } from 'vitest';
import { delayUntil, dueBetween, MAX_TIMER_MS, nextDueAt, type ScheduledItem } from './schedule';

const item = (key: string, at: number): ScheduledItem => ({ key, at, title: key, body: '' });

describe('dueBetween', () => {
  const items = [item('c', 30), item('a', 10), item('b', 20), item('d', 40)];

  it('returns items after the last check up to now, oldest first', () => {
    expect(dueBetween(items, 10, 30).map((i) => i.key)).toEqual(['b', 'c']);
  });

  it('excludes the lower bound and includes the upper bound', () => {
    expect(dueBetween(items, 20, 20)).toEqual([]);
    expect(dueBetween(items, 19, 20).map((i) => i.key)).toEqual(['b']);
  });
});

describe('nextDueAt', () => {
  it('is the earliest time strictly after the given moment', () => {
    expect(nextDueAt([item('b', 20), item('a', 10), item('c', 30)], 10)).toBe(20);
  });

  it('is null when nothing is upcoming', () => {
    expect(nextDueAt([item('a', 10)], 10)).toBeNull();
    expect(nextDueAt([], 0)).toBeNull();
  });
});

describe('delayUntil', () => {
  it('is the time left, never negative', () => {
    expect(delayUntil(150, 100)).toBe(50);
    expect(delayUntil(50, 100)).toBe(0);
  });

  it('is capped to what setTimeout can handle', () => {
    expect(delayUntil(100 * 24 * 3_600_000, 0)).toBe(MAX_TIMER_MS);
  });
});

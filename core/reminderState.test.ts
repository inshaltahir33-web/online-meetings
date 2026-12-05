import { describe, expect, it } from 'vitest';
import type { Reminder } from './reminders';
import { applyDone, applySnooze, fireOccurrence, nextAlertAt } from './reminderState';

const local = (d: number, h: number, m = 0) => new Date(2026, 11, d, h, m).getTime();

const reminder = (overrides: Partial<Reminder> = {}): Reminder => ({
  id: 'r1',
  title: 'Stretch',
  fireAt: local(9, 22),
  repeat: 'never',
  alertOffsetMin: 0,
  snoozeMin: 5,
  notes: '',
  enabled: true,
  snoozedUntil: null,
  lastFiredAt: null,
  anchorDay: 9,
  createdAt: 0,
  ...overrides,
});

describe('nextAlertAt', () => {
  it('is the event time minus the offset', () => {
    expect(nextAlertAt(reminder({ alertOffsetMin: 10 }))).toBe(local(9, 22) - 600_000);
  });
  it('is the snooze time while snoozed', () => {
    expect(nextAlertAt(reminder({ snoozedUntil: 123 }))).toBe(123);
  });
  it('is null once that occurrence fired, even after a restart', () => {
    expect(nextAlertAt(reminder({ lastFiredAt: local(9, 22) }))).toBeNull();
  });
  it('is null when disabled', () => {
    expect(nextAlertAt(reminder({ enabled: false }))).toBeNull();
  });
});

describe('fireOccurrence', () => {
  it('records the occurrence and keeps a one-off in Past', () => {
    const r = fireOccurrence(reminder(), local(9, 22));
    expect(r.lastFiredAt).toBe(local(9, 22));
    expect(r.fireAt).toBe(local(9, 22));
    expect(nextAlertAt(r)).toBeNull();
  });
  it('schedules the next occurrence for repeats', () => {
    const r = fireOccurrence(reminder({ repeat: 'daily' }), local(9, 22));
    expect(r.fireAt).toBe(local(10, 22));
    expect(nextAlertAt(r)).toBe(local(10, 22));
  });
  it('only clears the snooze when a snoozed alert fires', () => {
    const r = fireOccurrence(
      reminder({ repeat: 'daily', fireAt: local(10, 22), lastFiredAt: local(9, 22), snoozedUntil: 5 }),
      local(9, 23),
    );
    expect(r.snoozedUntil).toBeNull();
    expect(r.fireAt).toBe(local(10, 22));
    expect(r.lastFiredAt).toBe(local(9, 22));
  });
  it('skips repeat occurrences already in the past', () => {
    const r = fireOccurrence(reminder({ repeat: 'daily' }), local(12, 23));
    expect(r.fireAt).toBe(local(13, 22));
  });
});

describe('applySnooze / applyDone', () => {
  it('snoozes for snoozeMin from now', () => {
    expect(applySnooze(reminder(), local(9, 22)).snoozedUntil).toBe(local(9, 22, 5));
  });
  it('done clears a snooze', () => {
    expect(applyDone(reminder({ snoozedUntil: 5 })).snoozedUntil).toBeNull();
  });
  it('done marks a one-off as fired', () => {
    const r = applyDone(reminder());
    expect(r.lastFiredAt).toBe(local(9, 22));
    expect(nextAlertAt(r)).toBeNull();
  });
  it('done leaves a repeat on its next occurrence', () => {
    const fired = fireOccurrence(reminder({ repeat: 'daily' }), local(9, 22));
    const r = applyDone({ ...fired, snoozedUntil: local(9, 22, 5) });
    expect(r.snoozedUntil).toBeNull();
    expect(nextAlertAt(r)).toBe(local(10, 22));
  });
});

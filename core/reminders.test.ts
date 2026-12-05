import { describe, expect, it } from 'vitest';
import {
  draftFromReminder,
  emptyDraft,
  validateReminderDraft,
  detectMeetingLink,
  groupReminders,
  nextFireAt,
  parseReminderInput,
  rollForward,
  snoozedUntilLabel,
  type Reminder,
} from './reminders';

const local = (y: number, m: number, d: number, h = 9, min = 0) =>
  new Date(y, m - 1, d, h, min).getTime();

const reminder = (overrides: Partial<Reminder> = {}): Reminder => ({
  id: 'r',
  title: 'R',
  fireAt: local(2026, 12, 9, 22),
  repeat: 'never',
  alertOffsetMin: 0,
  snoozeMin: 10,
  notes: '',
  enabled: true,
  snoozedUntil: null,
  lastFiredAt: null,
  anchorDay: 9,
  createdAt: 0,
  ...overrides,
});

describe('nextFireAt', () => {
  it('never has no next time', () => {
    expect(nextFireAt(local(2026, 12, 9), 'never')).toBeNull();
  });
  it('daily adds a day', () => {
    expect(nextFireAt(local(2026, 12, 9, 22), 'daily')).toBe(local(2026, 12, 10, 22));
  });
  it('weekdays skips Saturday and Sunday', () => {
    expect(nextFireAt(local(2026, 12, 4, 9), 'weekdays')).toBe(local(2026, 12, 7, 9)); // Fri -> Mon
    expect(nextFireAt(local(2026, 12, 9, 9), 'weekdays')).toBe(local(2026, 12, 10, 9)); // Wed -> Thu
    expect(nextFireAt(local(2026, 12, 5, 9), 'weekdays')).toBe(local(2026, 12, 7, 9)); // Sat -> Mon
  });
  it('weekly adds seven days', () => {
    expect(nextFireAt(local(2026, 12, 28, 9), 'weekly')).toBe(local(2027, 1, 4, 9));
  });
  it('monthly keeps the day of month', () => {
    expect(nextFireAt(local(2026, 12, 15, 9), 'monthly')).toBe(local(2027, 1, 15, 9));
  });
  it('monthly on the 31st clamps to the last day of the month', () => {
    expect(nextFireAt(local(2026, 1, 31, 9), 'monthly', 31)).toBe(local(2026, 2, 28, 9));
    expect(nextFireAt(local(2028, 1, 31, 9), 'monthly', 31)).toBe(local(2028, 2, 29, 9));
  });
  it('monthly recovers the original day after a short month', () => {
    expect(nextFireAt(local(2026, 2, 28, 9), 'monthly', 31)).toBe(local(2026, 3, 31, 9));
  });
  it('keeps the wall-clock time', () => {
    expect(new Date(nextFireAt(local(2026, 12, 9, 22, 30), 'daily') ?? 0).getHours()).toBe(22);
  });
});

describe('rollForward', () => {
  it('leaves a future reminder alone', () => {
    const r = reminder({ repeat: 'daily' });
    expect(rollForward(r, local(2026, 12, 9, 21))).toBe(r.fireAt);
  });
  it('moves a repeating reminder past now', () => {
    const r = reminder({ repeat: 'daily' });
    expect(rollForward(r, local(2026, 12, 12, 10))).toBe(local(2026, 12, 12, 22));
  });
  it('keeps the monthly anchor day through short months', () => {
    const r = reminder({ repeat: 'monthly', fireAt: local(2026, 1, 31, 9), anchorDay: 31 });
    expect(rollForward(r, local(2026, 3, 1))).toBe(local(2026, 3, 31, 9));
  });
  it('does not move a non-repeating reminder', () => {
    const r = reminder();
    expect(rollForward(r, local(2027, 1, 1))).toBe(r.fireAt);
  });
});

describe('groupReminders', () => {
  const now = local(2026, 12, 9, 12);
  it('splits into Upcoming (soonest first) and Past (latest first)', () => {
    const groups = groupReminders(
      [
        reminder({ id: 'late', fireAt: local(2026, 12, 20) }),
        reminder({ id: 'old', fireAt: local(2026, 12, 1) }),
        reminder({ id: 'soon', fireAt: local(2026, 12, 10) }),
        reminder({ id: 'older', fireAt: local(2026, 11, 1) }),
      ],
      now,
    );
    expect(groups.map((g) => g.label)).toEqual(['Upcoming', 'Past']);
    expect(groups[0]?.reminders.map((r) => r.id)).toEqual(['soon', 'late']);
    expect(groups[1]?.reminders.map((r) => r.id)).toEqual(['old', 'older']);
  });
  it('omits empty groups', () => {
    expect(groupReminders([reminder({ fireAt: local(2026, 12, 20) })], now)).toHaveLength(1);
    expect(groupReminders([], now)).toEqual([]);
  });
  it('keeps a snoozed past reminder upcoming', () => {
    const r = reminder({ fireAt: local(2026, 12, 1), snoozedUntil: now + 1000 });
    expect(groupReminders([r], now)[0]?.label).toBe('Upcoming');
  });
  it('keeps a reminder upcoming while snoozedUntil is set, even if that time has passed', () => {
    const r = reminder({ fireAt: local(2026, 12, 1), snoozedUntil: now - 1000 });
    expect(groupReminders([r], now)[0]?.label).toBe('Upcoming');
  });
  it('orders a snoozed reminder in Upcoming by its snooze time', () => {
    const groups = groupReminders(
      [
        reminder({ id: 'late', fireAt: local(2026, 12, 20) }),
        reminder({ id: 'snoozed', fireAt: local(2026, 12, 1), snoozedUntil: local(2026, 12, 15) }),
        reminder({ id: 'soon', fireAt: local(2026, 12, 10) }),
      ],
      now,
    );
    expect(groups[0]?.reminders.map((r) => r.id)).toEqual(['soon', 'snoozed', 'late']);
  });
});

describe('snoozedUntilLabel', () => {
  it('shows the snooze time while snoozed', () => {
    expect(snoozedUntilLabel(reminder({ snoozedUntil: local(2026, 12, 9, 22, 5) }))).toBe(
      'Snoozed until 10:05 PM',
    );
  });
  it('is null when not snoozed', () => {
    expect(snoozedUntilLabel(reminder({ snoozedUntil: null }))).toBeNull();
  });
});

describe('detectMeetingLink', () => {
  it('finds Meet, Zoom and Teams links', () => {
    expect(detectMeetingLink('join https://meet.google.com/abc-defg-hij now')).toBe(
      'https://meet.google.com/abc-defg-hij',
    );
    expect(detectMeetingLink('https://us02web.zoom.us/j/123456789?pwd=x')).toBe(
      'https://us02web.zoom.us/j/123456789?pwd=x',
    );
    expect(detectMeetingLink('https://teams.microsoft.com/l/meetup-join/abc')).toBe(
      'https://teams.microsoft.com/l/meetup-join/abc',
    );
    expect(detectMeetingLink('https://teams.live.com/meet/9876')).toBe(
      'https://teams.live.com/meet/9876',
    );
  });
  it('strips trailing punctuation', () => {
    expect(detectMeetingLink('(https://meet.google.com/abc-defg-hij).')).toBe(
      'https://meet.google.com/abc-defg-hij',
    );
  });
  it('ignores other links, look-alike hosts and plain text', () => {
    expect(detectMeetingLink('https://example.com/zoom.us')).toBeNull();
    expect(detectMeetingLink('https://evilzoom.us/j/1')).toBeNull();
    expect(detectMeetingLink('Go to Shopping')).toBeNull();
  });
});

describe('parseReminderInput', () => {
  const valid = {
    title: ' Hi ',
    fireAt: 5,
    repeat: 'daily',
    alertOffsetMin: 5,
    snoozeMin: 10,
    notes: ' n ',
  };
  it('accepts and trims a valid input', () => {
    expect(parseReminderInput(valid)).toEqual({ ...valid, title: 'Hi', notes: 'n' });
  });
  it.each([
    ['empty title', { title: '  ' }],
    ['bad repeat', { repeat: 'hourly' }],
    ['bad offset', { alertOffsetMin: 7 }],
    ['bad snooze', { snoozeMin: 0 }],
    ['non-finite time', { fireAt: Number.NaN }],
    ['missing notes', { notes: undefined }],
  ])('rejects %s', (_name, patch) => {
    expect(parseReminderInput({ ...valid, ...patch })).toBeNull();
  });
  it('rejects non-objects', () => {
    expect(parseReminderInput(null)).toBeNull();
  });
});

describe('reminder drafts', () => {
  const now = new Date(2026, 11, 9, 21, 30);
  it('starts today at the next full hour with defaults', () => {
    expect(emptyDraft(now)).toEqual({
      title: '',
      date: '2026-12-09',
      time: '22:00',
      repeat: 'never',
      alertOffsetMin: 0,
      snoozeMin: 10,
      notes: '',
    });
  });
  it('round-trips through a reminder', () => {
    const draft = { ...emptyDraft(now), title: 'T', repeat: 'weekly' as const, alertOffsetMin: 15 };
    const result = validateReminderDraft(draft, now);
    if (!result.ok) throw new Error(result.error);
    expect(result.input.fireAt).toBe(local(2026, 12, 9, 22));
    expect(draftFromReminder(reminder({ ...result.input }))).toEqual(draft);
  });
  it('requires a title, date and time', () => {
    expect(validateReminderDraft(emptyDraft(now), now)).toMatchObject({ ok: false });
    const ok = { ...emptyDraft(now), title: 'T' };
    expect(validateReminderDraft({ ...ok, date: '' }, now)).toMatchObject({ ok: false });
    expect(validateReminderDraft({ ...ok, time: '' }, now)).toMatchObject({ ok: false });
  });
});

import { describe, expect, it } from 'vitest';
import {
  draftFromTask,
  formatChipDate,
  formatDdMmYyyy,
  joinTime,
  parseTimeText,
  shiftIsoDate,
  splitTime,
  todayIso,
  formatTime12,
  groupTasks,
  nextFullHour,
  parseDdMmYyyy,
  parseTaskInput,
  resolveDueAt,
  sortByDue,
  validateDraft,
  type Task,
} from './tasks';

// All dates are built in local time, so the tests pass in any timezone.
const at = (y: number, m: number, d: number, h = 0, min = 0) =>
  new Date(y, m - 1, d, h, min).getTime();

function task(overrides: Partial<Task> = {}): Task {
  return {
    id: 'id',
    title: 'Title',
    dueAt: null,
    notes: '',
    completed: false,
    completedAt: null,
    createdAt: 0,
    ...overrides,
  };
}

describe('nextFullHour', () => {
  it('rounds up to the next hour', () => {
    expect(nextFullHour(new Date(at(2026, 12, 5, 21, 15)))).toBe('22:00');
  });

  it('moves on an hour when already on the hour', () => {
    expect(nextFullHour(new Date(at(2026, 12, 5, 9, 0)))).toBe('10:00');
  });

  it('wraps past midnight', () => {
    expect(nextFullHour(new Date(at(2026, 12, 5, 23, 30)))).toBe('00:00');
  });
});

describe('dd/mm/yyyy', () => {
  it('formats with leading zeros', () => {
    expect(formatDdMmYyyy('2026-03-04')).toBe('04/03/2026');
    expect(formatDdMmYyyy('')).toBe('');
  });

  it('parses to an ISO date', () => {
    expect(parseDdMmYyyy('14/12/2026')).toBe('2026-12-14');
    expect(parseDdMmYyyy(' 4/3/2026 ')).toBe('2026-03-04');
  });

  it('rejects impossible or malformed dates', () => {
    expect(parseDdMmYyyy('31/02/2026')).toBeNull();
    expect(parseDdMmYyyy('29/02/2026')).toBeNull();
    expect(parseDdMmYyyy('29/02/2024')).toBe('2024-02-29');
    expect(parseDdMmYyyy('12/2026')).toBeNull();
    expect(parseDdMmYyyy('aa/bb/cccc')).toBeNull();
  });
});

describe('display formats', () => {
  it('formats the chip date', () => {
    expect(formatChipDate(at(2026, 12, 14, 20))).toBe('14 Dec 2026');
  });

  it('formats 12-hour times, padded or not', () => {
    expect(formatTime12('20:00', true)).toBe('08:00 PM');
    expect(formatTime12('22:00')).toBe('10:00 PM');
    expect(formatTime12('00:05')).toBe('12:05 AM');
    expect(formatTime12('12:30')).toBe('12:30 PM');
    expect(formatTime12('')).toBe('');
  });
});

describe('resolveDueAt', () => {
  const now = new Date(at(2026, 12, 5, 21, 15));

  it('combines date and time', () => {
    expect(resolveDueAt('2026-12-14', '20:00', now)).toBe(at(2026, 12, 14, 20));
  });

  it('is null with neither date nor time', () => {
    expect(resolveDueAt('', '', now)).toBeNull();
  });

  it('uses 09:00 for a date without a time', () => {
    expect(resolveDueAt('2026-12-14', '', now)).toBe(at(2026, 12, 14, 9));
  });

  it('uses the next occurrence of a time without a date', () => {
    expect(resolveDueAt('', '22:00', now)).toBe(at(2026, 12, 5, 22));
    expect(resolveDueAt('', '08:00', now)).toBe(at(2026, 12, 6, 8));
  });
});

describe('validateDraft', () => {
  const now = new Date(at(2026, 12, 5, 21, 15));

  it('requires a title', () => {
    expect(validateDraft({ title: '   ', date: '', time: '', notes: '' }, now)).toEqual({
      ok: false,
      error: 'Enter a task title.',
    });
  });

  it('trims and resolves the due time', () => {
    expect(
      validateDraft({ title: ' Call ', date: '2026-12-14', time: '20:00', notes: ' n ' }, now),
    ).toEqual({ ok: true, input: { title: 'Call', dueAt: at(2026, 12, 14, 20), notes: 'n' } });
  });

  it('round-trips through draftFromTask', () => {
    const t = task({ title: 'A', dueAt: at(2026, 12, 14, 20, 5), notes: 'x' });
    expect(draftFromTask(t)).toEqual({ title: 'A', date: '2026-12-14', time: '20:05', notes: 'x' });
    expect(draftFromTask(task())).toMatchObject({ date: '', time: '' });
  });
});

describe('parseTaskInput', () => {
  it('accepts a valid input from IPC', () => {
    expect(parseTaskInput({ title: ' T ', dueAt: 5, notes: '' })).toEqual({
      title: 'T',
      dueAt: 5,
      notes: '',
    });
    expect(parseTaskInput({ title: 'T', dueAt: null, notes: 'n' })).not.toBeNull();
  });

  it('rejects anything malformed', () => {
    expect(parseTaskInput(null)).toBeNull();
    expect(parseTaskInput({ title: '', dueAt: null, notes: '' })).toBeNull();
    expect(parseTaskInput({ title: 'T', dueAt: 'soon', notes: '' })).toBeNull();
    expect(parseTaskInput({ title: 'T', dueAt: Number.NaN, notes: '' })).toBeNull();
    expect(parseTaskInput({ title: 'T', dueAt: null, notes: 3 })).toBeNull();
  });
});

describe('sortByDue', () => {
  it('sorts by due time, undated last, then by creation', () => {
    const tasks = [
      task({ id: 'none-late', createdAt: 2 }),
      task({ id: 'b', dueAt: 20 }),
      task({ id: 'none-early', createdAt: 1 }),
      task({ id: 'a', dueAt: 10 }),
    ];
    expect(sortByDue(tasks).map((t) => t.id)).toEqual(['a', 'b', 'none-early', 'none-late']);
  });

  it('does not mutate its input', () => {
    const tasks = [task({ id: 'b', dueAt: 2 }), task({ id: 'a', dueAt: 1 })];
    sortByDue(tasks);
    expect(tasks[0]?.id).toBe('b');
  });
});

describe('groupTasks', () => {
  const now = new Date(at(2026, 12, 5, 10));

  it('groups into Today, Tomorrow, dated labels and No date, in due order', () => {
    const groups = groupTasks(
      [
        task({ id: 'later', dueAt: at(2026, 12, 14, 20) }),
        task({ id: 'none' }),
        task({ id: 'tomorrow', dueAt: at(2026, 12, 6, 8) }),
        task({ id: 'today-2', dueAt: at(2026, 12, 5, 23, 59) }),
        task({ id: 'today-1', dueAt: at(2026, 12, 5, 0, 0) }),
        task({ id: 'overdue', dueAt: at(2026, 12, 1, 9) }),
      ],
      now,
    );
    expect(groups.map((g) => [g.label, g.tasks.map((t) => t.id)])).toEqual([
      ['1 Dec 2026', ['overdue']],
      ['Today', ['today-1', 'today-2']],
      ['Tomorrow', ['tomorrow']],
      ['14 Dec 2026', ['later']],
      ['No date', ['none']],
    ]);
  });

  it('returns no groups for no tasks', () => {
    expect(groupTasks([], now)).toEqual([]);
  });
});

describe('12h <-> 24h', () => {
  it('splits 24h time into 12h parts', () => {
    expect(splitTime('00:00')).toEqual({ hour: 12, minute: 0, pm: false });
    expect(splitTime('09:05')).toEqual({ hour: 9, minute: 5, pm: false });
    expect(splitTime('12:00')).toEqual({ hour: 12, minute: 0, pm: true });
    expect(splitTime('22:30')).toEqual({ hour: 10, minute: 30, pm: true });
    expect(splitTime('24:00')).toBeNull();
    expect(splitTime('')).toBeNull();
  });

  it('joins 12h parts back, round-tripping every minute of the day', () => {
    expect(joinTime({ hour: 12, minute: 0, pm: false })).toBe('00:00');
    expect(joinTime({ hour: 12, minute: 0, pm: true })).toBe('12:00');
    expect(joinTime({ hour: 10, minute: 5, pm: true })).toBe('22:05');
    for (let h = 0; h < 24; h++) {
      const t = `${String(h).padStart(2, '0')}:45`;
      expect(joinTime(splitTime(t) ?? { hour: 0, minute: 0, pm: false })).toBe(t);
    }
  });

  it('parses typed times', () => {
    expect(parseTimeText('10:00 PM')).toBe('22:00');
    expect(parseTimeText('10pm')).toBe('22:00');
    expect(parseTimeText('7:05 am')).toBe('07:05');
    expect(parseTimeText('12:15 AM')).toBe('00:15');
    expect(parseTimeText('12 pm')).toBe('12:00');
    expect(parseTimeText('22:00')).toBe('22:00');
    expect(parseTimeText('13pm')).toBeNull();
    expect(parseTimeText('10:60 PM')).toBeNull();
    expect(parseTimeText('10')).toBeNull();
    expect(parseTimeText('abc')).toBeNull();
  });
});

describe('date helpers', () => {
  it('shifts across month and year ends', () => {
    expect(shiftIsoDate('2026-12-31', 1)).toBe('2027-01-01');
    expect(shiftIsoDate('2026-03-01', -1)).toBe('2026-02-28');
    expect(shiftIsoDate('2026-03-04', 7)).toBe('2026-03-11');
  });

  it('formats today', () => {
    expect(todayIso(new Date(2026, 11, 5, 23, 59))).toBe('2026-12-05');
  });
});

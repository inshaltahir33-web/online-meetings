import { describe, expect, it } from 'vitest';
import { addMonths, daysInMonth, monthGrid, monthLabel, mondayOffset } from './calendarGrid';

// Months are 0-based, like Date: 0 = January, 11 = December.
describe('daysInMonth', () => {
  it('handles 30 and 31 day months', () => {
    expect(daysInMonth(2026, 0)).toBe(31);
    expect(daysInMonth(2026, 3)).toBe(30);
    expect(daysInMonth(2026, 11)).toBe(31);
  });

  it('gives February 28 days in a common year and 29 in a leap year', () => {
    expect(daysInMonth(2026, 1)).toBe(28);
    expect(daysInMonth(2024, 1)).toBe(29);
    expect(daysInMonth(2000, 1)).toBe(29);
    expect(daysInMonth(1900, 1)).toBe(28);
  });
});

describe('mondayOffset', () => {
  it('is 0 when the month starts on a Monday', () => {
    expect(mondayOffset(2026, 5)).toBe(0); // 1 June 2026
  });

  it('is 1 when the month starts on a Tuesday', () => {
    expect(mondayOffset(2026, 11)).toBe(1); // 1 December 2026
  });

  it('is 6 when the month starts on a Sunday', () => {
    expect(mondayOffset(2026, 1)).toBe(6); // 1 February 2026
  });
});

describe('monthGrid', () => {
  it('pads the start with blanks, then lists every day', () => {
    const grid = monthGrid(2026, 11);
    expect(grid).toHaveLength(1 + 31);
    expect(grid[0]).toBeNull();
    expect(grid[1]).toBe(1);
    expect(grid.at(-1)).toBe(31);
  });

  it('fits a leap February starting on Thursday', () => {
    const grid = monthGrid(2024, 1);
    expect(grid.filter((d) => d === null)).toHaveLength(3);
    expect(grid.at(-1)).toBe(29);
  });
});

describe('addMonths', () => {
  it('wraps forward and back across years', () => {
    expect(addMonths(2026, 11, 1)).toEqual({ year: 2027, month: 0 });
    expect(addMonths(2026, 0, -1)).toEqual({ year: 2025, month: 11 });
    expect(addMonths(2026, 4, 0)).toEqual({ year: 2026, month: 4 });
  });
});

describe('monthLabel', () => {
  it('formats month and year', () => {
    expect(monthLabel(2026, 11)).toBe('December 2026');
  });
});

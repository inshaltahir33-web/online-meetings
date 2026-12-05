/** Month-grid date math for the Calendar screen. Months are 0-based (0 = January). UTC avoids DST shifts. */

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export const WEEKDAYS_MONDAY_FIRST = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const;

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
}

/** Number of blank cells before day 1 in a Monday-first week. */
export function mondayOffset(year: number, month: number): number {
  return (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7;
}

/** Leading blanks (null) followed by the day numbers 1..n. */
export function monthGrid(year: number, month: number): (number | null)[] {
  const blanks: null[] = Array.from({ length: mondayOffset(year, month) }, () => null);
  const days = Array.from({ length: daysInMonth(year, month) }, (_, i) => i + 1);
  return [...blanks, ...days];
}

export function addMonths(
  year: number,
  month: number,
  delta: number,
): { year: number; month: number } {
  const total = year * 12 + month + delta;
  return { year: Math.floor(total / 12), month: ((total % 12) + 12) % 12 };
}

export function monthLabel(year: number, month: number): string {
  return `${MONTH_NAMES[month] ?? ''} ${year}`;
}

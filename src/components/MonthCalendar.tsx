import { CaretLeft, CaretRight } from '@phosphor-icons/react';
import { monthGrid, monthLabel, WEEKDAYS_MONDAY_FIRST } from '../../core/calendarGrid';
import { Button } from './Button';
import { IconButton } from './IconButton';

interface MonthCalendarProps {
  year: number;
  /** 0-based month. */
  month: number;
  today: Date;
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
}

/** Monday-first month grid card with ‹ Month Year › navigation. */
export function MonthCalendar({ year, month, today, onPrev, onNext, onToday }: MonthCalendarProps) {
  const isThisMonth = today.getFullYear() === year && today.getMonth() === month;
  const label = monthLabel(year, month);

  return (
    <section aria-label={label} className="overflow-hidden rounded-card border border-border bg-bg">
      <header className="flex items-center gap-2 bg-card px-4 py-3">
        <IconButton aria-label="Previous month" tone="plain" onClick={onPrev}>
          <CaretLeft size={20} weight="bold" aria-hidden />
        </IconButton>
        <h2 className="flex-1 text-center text-title-sheet font-bold text-text" aria-live="polite">
          {label}
        </h2>
        <Button variant="secondary" onClick={onToday} disabled={isThisMonth}>
          Today
        </Button>
        <IconButton aria-label="Next month" tone="plain" onClick={onNext}>
          <CaretRight size={20} weight="bold" aria-hidden />
        </IconButton>
      </header>
      <div className="grid grid-cols-7 gap-2 p-2">
        {WEEKDAYS_MONDAY_FIRST.map((day) => (
          <div key={day} className="py-3 text-center text-ui-base text-text">
            {day}
          </div>
        ))}
        {monthGrid(year, month).map((day, i) => {
          if (day === null) return <div key={`blank-${i}`} aria-hidden />;
          const isToday = isThisMonth && today.getDate() === day;
          return (
            <div
              key={day}
              aria-current={isToday ? 'date' : undefined}
              className="flex h-[76px] items-end justify-between rounded-2xl bg-card px-3 py-2"
            >
              <span className="flex items-center gap-1 text-ui-sm text-success">
                {isToday && (
                  <>
                    <span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden />
                    Today
                  </>
                )}
              </span>
              <span className="text-ui-lg text-text">{day}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

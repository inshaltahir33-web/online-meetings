import { useId, useState, type KeyboardEvent } from 'react';
import { CalendarDots, CaretLeft, CaretRight } from '@phosphor-icons/react';
import { addMonths, monthGrid, monthLabel, WEEKDAYS_MONDAY_FIRST } from '../../core/calendarGrid';
import { formatDdMmYyyy, parseDdMmYyyy, shiftIsoDate, todayIso } from '../../core/tasks';
import { cx } from './cx';
import { IconButton } from './IconButton';
import { usePopover } from './usePopover';

const pad = (n: number) => String(n).padStart(2, '0');
const isoOf = (year: number, month: number, day: number) => `${year}-${pad(month + 1)}-${pad(day)}`;

function monthOf(iso: string): { year: number; month: number } {
  const [y = 0, m = 1] = iso.split('-').map(Number);
  return { year: y, month: m - 1 };
}

interface DatePickerProps {
  label: string;
  /** "yyyy-mm-dd" or "". */
  value: string;
  onChange: (value: string) => void;
  /** Told whether the typed text is a real date (or empty). */
  onValidChange: (valid: boolean) => void;
}

/** Date shown as dd/mm/yyyy. Type it, use ↑/↓ (±1 day), or open the month popover (Monday first). */
export function DatePicker({ label, value, onChange, onValidChange }: DatePickerProps) {
  const id = useId();
  const { open, setOpen, root } = usePopover();
  const today = todayIso(new Date());
  const [text, setText] = useState(formatDdMmYyyy(value));
  const [shown, setShown] = useState(value);
  const [view, setView] = useState(() => monthOf(value || today));
  if (value !== shown) {
    setShown(value);
    setText(formatDdMmYyyy(value));
    if (value) setView(monthOf(value));
  }
  const invalid = text.trim() !== '' && parseDdMmYyyy(text) === null;

  function handleText(next: string) {
    setText(next);
    const iso = next.trim() ? parseDdMmYyyy(next) : '';
    onValidChange(iso !== null);
    if (iso !== null) onChange(iso);
  }

  function pick(iso: string) {
    onValidChange(true);
    onChange(iso);
  }

  function shift(days: number) {
    pick(shiftIsoDate(value || today, days));
  }

  function handleInputKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
    event.preventDefault();
    shift(event.key === 'ArrowUp' ? 1 : -1);
  }

  function handleGridKeyDown(event: KeyboardEvent) {
    const days: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7,
    };
    const delta = days[event.key];
    if (delta !== undefined) {
      event.preventDefault();
      shift(delta);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      setOpen(false);
    }
  }

  const toggle = () => {
    if (!open) setView(monthOf(value || today));
    setOpen(!open);
  };
  const go = (delta: number) => setView(addMonths(view.year, view.month, delta));
  const title = monthLabel(view.year, view.month);

  return (
    <div ref={root} className="relative flex flex-col gap-2">
      <label htmlFor={id} className="text-ui-sm font-medium text-text">
        {label}
      </label>
      <div className="flex h-control items-center gap-2 rounded-full border border-border bg-card pl-4 pr-1 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary">
        <input
          id={id}
          value={text}
          placeholder="dd/mm/yyyy"
          inputMode="numeric"
          aria-invalid={invalid}
          aria-describedby={invalid ? `${id}-error` : undefined}
          onChange={(event) => handleText(event.target.value)}
          onKeyDown={handleInputKeyDown}
          className="min-w-0 flex-1 bg-transparent text-ui-base text-text outline-none placeholder:text-secondary"
        />
        <button
          type="button"
          aria-label={`Pick ${label.toLowerCase()}`}
          aria-expanded={open}
          onClick={toggle}
          className="flex h-[30px] w-[30px] items-center justify-center rounded-full text-text hover:bg-muted"
        >
          <CalendarDots size={20} aria-hidden />
        </button>
      </div>
      {invalid && (
        <p id={`${id}-error`} className="text-ui-sm text-danger">
          Enter a date as dd/mm/yyyy.
        </p>
      )}
      {open && (
        <div
          role="dialog"
          aria-label={`Pick ${label.toLowerCase()}`}
          className="absolute left-0 top-full z-20 mt-2 w-72 rounded-card border border-border bg-card p-3 shadow-badge"
        >
          <div className="mb-2 flex items-center gap-1">
            <IconButton aria-label="Previous month" tone="plain" onClick={() => go(-1)}>
              <CaretLeft size={18} weight="bold" aria-hidden />
            </IconButton>
            <h3
              className="flex-1 text-center text-ui-base font-semibold text-text"
              aria-live="polite"
            >
              {title}
            </h3>
            <IconButton aria-label="Next month" tone="plain" onClick={() => go(1)}>
              <CaretRight size={18} weight="bold" aria-hidden />
            </IconButton>
          </div>
          <div
            role="grid"
            aria-label={title}
            tabIndex={0}
            onKeyDown={handleGridKeyDown}
            className="grid grid-cols-7 gap-1 rounded-2xl outline-none focus-visible:outline-2 focus-visible:outline-primary"
          >
            {WEEKDAYS_MONDAY_FIRST.map((day) => (
              <div key={day} className="py-1 text-center text-ui-sm text-secondary" aria-hidden>
                {day.slice(0, 2)}
              </div>
            ))}
            {monthGrid(view.year, view.month).map((day, i) => {
              if (day === null) return <div key={`blank-${i}`} aria-hidden />;
              const iso = isoOf(view.year, view.month, day);
              const selected = iso === value;
              const isToday = iso === today;
              return (
                <button
                  key={day}
                  type="button"
                  tabIndex={-1}
                  aria-label={formatDdMmYyyy(iso)}
                  aria-pressed={selected}
                  aria-current={isToday ? 'date' : undefined}
                  onClick={() => {
                    pick(iso);
                    setOpen(false);
                  }}
                  className={cx(
                    'flex h-9 items-center justify-center rounded-full text-ui-base',
                    selected
                      ? 'bg-primary font-semibold text-on-primary'
                      : isToday
                        ? 'border border-primary font-semibold text-primary hover:bg-muted'
                        : 'text-text hover:bg-muted',
                  )}
                >
                  {day}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

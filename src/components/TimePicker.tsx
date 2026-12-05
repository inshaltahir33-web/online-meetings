import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Clock } from '@phosphor-icons/react';
import { formatTime12, joinTime, parseTimeText, splitTime, type Time12 } from '../../core/tasks';
import { cx } from './cx';
import { usePopover } from './usePopover';

const HOURS = Array.from({ length: 12 }, (_, i) => i + 1);
const MINUTES = Array.from({ length: 60 }, (_, i) => i);
const MERIDIEMS = ['AM', 'PM'] as const;
const EMPTY: Time12 = { hour: 12, minute: 0, pm: false };

const pad = (n: number) => String(n).padStart(2, '0');

/** "HH:mm" moved by `minutes` (wrapping around midnight). */
function shiftTime(time: string, minutes: number): string {
  const parts = splitTime(time) ?? EMPTY;
  const total = (Number(joinTime(parts).slice(0, 2)) * 60 + parts.minute + minutes) % 1440;
  const wrapped = (total + 1440) % 1440;
  return `${pad(Math.floor(wrapped / 60))}:${pad(wrapped % 60)}`;
}

interface ColumnProps {
  label: string;
  items: readonly (number | string)[];
  selected: number | string;
  format: (item: number | string) => string;
  onPick: (item: number | string) => void;
  onStep: (delta: number) => void;
  onEnter: () => void;
}

function Column({ label, items, selected, format, onPick, onStep, onEnter }: ColumnProps) {
  const list = useRef<HTMLDivElement>(null);

  useEffect(() => {
    list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView?.({ block: 'center' });
  }, [selected]);

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      onStep(event.key === 'ArrowUp' ? -1 : 1);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      onEnter();
    }
  }

  return (
    <div
      ref={list}
      role="listbox"
      aria-label={label}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className="flex h-48 w-16 flex-col gap-1 overflow-y-auto rounded-2xl p-1 outline-none focus-visible:outline-2 focus-visible:outline-primary"
    >
      {items.map((item) => {
        const active = item === selected;
        return (
          <div
            key={item}
            role="option"
            aria-selected={active}
            onClick={() => onPick(item)}
            className={cx(
              'flex h-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-ui-base',
              active ? 'bg-primary font-semibold text-on-primary' : 'text-text hover:bg-muted',
            )}
          >
            {format(item)}
          </div>
        );
      })}
    </div>
  );
}

interface TimePickerProps {
  label: string;
  /** "HH:mm" (24h) or "". */
  value: string;
  onChange: (value: string) => void;
}

/** Time shown as "10:00 PM". Type it, use ↑/↓ (Shift = hour), or open the hour/minute/AM-PM popover. */
export function TimePicker({ label, value, onChange }: TimePickerProps) {
  const id = useId();
  const { open, setOpen, root } = usePopover();
  const [text, setText] = useState(value ? formatTime12(value) : '');
  const [shown, setShown] = useState(value);
  if (value !== shown) {
    setShown(value);
    setText(value ? formatTime12(value) : '');
  }
  const parts = splitTime(value) ?? EMPTY;
  const invalid = text.trim() !== '' && parseTimeText(text) === null;

  function commitText() {
    if (text.trim() === '') return onChange('');
    const parsed = parseTimeText(text);
    if (parsed !== null) onChange(parsed);
    else setText(value ? formatTime12(value) : '');
  }

  function handleInputKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter') {
      commitText();
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      const sign = event.key === 'ArrowUp' ? 1 : -1;
      const base = parseTimeText(text) ?? value;
      onChange(shiftTime(base, sign * (event.shiftKey ? 60 : 1)));
    }
  }

  const set = (patch: Partial<Time12>) => onChange(joinTime({ ...parts, ...patch }));
  const step = <T extends number | string>(items: readonly T[], current: T, delta: number): T =>
    items[(items.indexOf(current) + delta + items.length) % items.length] ?? current;

  return (
    <div ref={root} className="relative flex flex-col gap-2">
      <label htmlFor={id} className="text-ui-sm font-medium text-text">
        {label}
      </label>
      <div className="flex h-control items-center gap-2 rounded-full border border-border bg-card pl-4 pr-1 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary">
        <input
          id={id}
          value={text}
          placeholder="10:00 PM"
          aria-invalid={invalid}
          onChange={(event) => setText(event.target.value)}
          onBlur={commitText}
          onKeyDown={handleInputKeyDown}
          className="min-w-0 flex-1 bg-transparent text-ui-base text-text outline-none placeholder:text-secondary"
        />
        <button
          type="button"
          aria-label={`Pick ${label.toLowerCase()}`}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="flex h-[30px] w-[30px] items-center justify-center rounded-full text-text hover:bg-muted"
        >
          <Clock size={20} aria-hidden />
        </button>
      </div>
      {invalid && <p className="text-ui-sm text-danger">Enter a time like 10:00 PM.</p>}
      {open && (
        <div
          role="dialog"
          aria-label={`Pick ${label.toLowerCase()}`}
          className="absolute left-0 top-full z-20 mt-2 flex gap-1 rounded-card border border-border bg-card p-2 shadow-badge"
        >
          <Column
            label="Hour"
            items={HOURS}
            selected={parts.hour}
            format={(h) => pad(Number(h))}
            onPick={(hour) => set({ hour: Number(hour) })}
            onStep={(d) => set({ hour: step(HOURS, parts.hour, d) })}
            onEnter={() => setOpen(false)}
          />
          <Column
            label="Minute"
            items={MINUTES}
            selected={parts.minute}
            format={(m) => pad(Number(m))}
            onPick={(minute) => set({ minute: Number(minute) })}
            onStep={(d) => set({ minute: step(MINUTES, parts.minute, d) })}
            onEnter={() => setOpen(false)}
          />
          <Column
            label="AM or PM"
            items={MERIDIEMS}
            selected={parts.pm ? 'PM' : 'AM'}
            format={String}
            onPick={(item) => set({ pm: item === 'PM' })}
            onStep={() => set({ pm: !parts.pm })}
            onEnter={() => setOpen(false)}
          />
        </div>
      )}
    </div>
  );
}

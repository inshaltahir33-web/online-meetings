import { CaretDown } from '@phosphor-icons/react';

interface Option<T extends string> {
  value: T;
  label: string;
}

interface SelectProps<T extends string> {
  options: readonly Option<T>[];
  value: T;
  onChange: (value: T) => void;
  'aria-label': string;
}

/** Pill-shaped native dropdown. */
export function Select<T extends string>({
  options,
  value,
  onChange,
  'aria-label': ariaLabel,
}: SelectProps<T>) {
  return (
    <div className="relative w-40 shrink-0">
      <select
        aria-label={ariaLabel}
        value={value}
        onChange={(event) => {
          const next = options.find((o) => o.value === event.target.value);
          if (next) onChange(next.value);
        }}
        className="h-control w-full appearance-none rounded-full bg-card pl-4 pr-10 text-ui-base text-text shadow-card"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <CaretDown
        size={16}
        weight="bold"
        aria-hidden
        className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-text"
      />
    </div>
  );
}

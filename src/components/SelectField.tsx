import { useId } from 'react';
import { CaretDown } from '@phosphor-icons/react';

interface SelectFieldProps<T extends string> {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

/** Labelled pill dropdown that fills its column, for forms. */
export function SelectField<T extends string>({
  label,
  options,
  value,
  onChange,
}: SelectFieldProps<T>) {
  const id = useId();
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <label htmlFor={id} className="text-ui-sm font-medium text-text">
        {label}
      </label>
      <div className="relative">
        <select
          id={id}
          value={value}
          onChange={(event) => {
            const next = options.find((o) => o.value === event.target.value);
            if (next) onChange(next.value);
          }}
          className="h-control w-full appearance-none rounded-full border border-border bg-card pl-4 pr-10 text-ui-base text-text"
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
    </div>
  );
}

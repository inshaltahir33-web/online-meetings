import { useId } from 'react';

interface TextAreaProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  hint?: string;
  rows?: number;
}

export function TextArea({ label, value, onChange, placeholder, hint, rows = 4 }: TextAreaProps) {
  const id = useId();
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-ui-sm font-medium text-text">
        {label}
      </label>
      <textarea
        id={id}
        rows={rows}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="resize-none rounded-card border border-border bg-card px-4 py-2.5 text-ui-base text-text placeholder:text-secondary"
      />
      {hint && <p className="text-ui-sm text-secondary">{hint}</p>}
    </div>
  );
}

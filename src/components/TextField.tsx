import { useId, useRef } from 'react';

interface TextFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  /** Shows the Paste button, which turns into Clear once the field has text. Default true. */
  showPaste?: boolean;
}

export function TextField({
  label,
  value,
  onChange,
  placeholder,
  showPaste = true,
}: TextFieldProps) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const action = value ? 'Clear' : 'Paste';

  async function handleAction() {
    if (value) {
      onChange('');
      input.current?.focus();
      return;
    }
    try {
      onChange(await navigator.clipboard.readText());
    } catch {
      // Clipboard unavailable or permission denied: leave the field as it is.
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-ui-sm font-medium text-text">
        {label}
      </label>
      <div className="flex items-center gap-2 h-control rounded-full border border-border bg-card pl-4 pr-1 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary">
        <input
          ref={input}
          id={id}
          value={value}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
          className="min-w-0 flex-1 bg-transparent text-ui-base text-text outline-none placeholder:text-secondary"
        />
        {showPaste && (
          <button
            type="button"
            aria-label={`${action} ${label}`}
            onClick={() => void handleAction()}
            className="h-[30px] rounded-full bg-muted px-3 text-ui-sm text-text transition hover:brightness-95"
          >
            {action}
          </button>
        )}
      </div>
    </div>
  );
}

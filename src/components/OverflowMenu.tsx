import { useEffect, useId, useRef, useState } from 'react';
import { DotsThreeVertical } from '@phosphor-icons/react';
import { cx } from './cx';
import { IconButton } from './IconButton';

export interface OverflowMenuItem {
  label: string;
  onSelect: () => void;
  tone?: 'default' | 'danger';
}

interface OverflowMenuProps {
  'aria-label': string;
  items: OverflowMenuItem[];
}

/** ⋮ button that opens a small menu below it. */
export function OverflowMenu({ 'aria-label': ariaLabel, items }: OverflowMenuProps) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    root.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    function onPointerDown(event: MouseEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [open]);

  function close() {
    setOpen(false);
    trigger.current?.focus();
  }

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key === 'Escape') {
      event.stopPropagation();
      close();
      return;
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    const nodes = Array.from(
      root.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [],
    );
    const at = nodes.indexOf(document.activeElement as HTMLElement);
    const step = event.key === 'ArrowDown' ? 1 : -1;
    nodes[(at + step + nodes.length) % nodes.length]?.focus();
  }

  return (
    <div ref={root} className="relative" onKeyDown={onKeyDown}>
      <IconButton
        ref={trigger}
        aria-label={ariaLabel}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((o) => !o)}
      >
        <DotsThreeVertical size={22} weight="bold" aria-hidden />
      </IconButton>
      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label={ariaLabel}
          className="absolute right-0 top-full z-20 mt-1 w-36 rounded-card border border-border bg-card p-1.5 shadow-badge"
        >
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              onClick={() => {
                close();
                item.onSelect();
              }}
              className={cx(
                'flex w-full rounded-lg px-3 py-2 text-left text-ui-base hover:bg-muted focus-visible:bg-muted',
                item.tone === 'danger' ? 'text-danger' : 'text-text',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

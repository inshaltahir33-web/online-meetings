import { useEffect, useRef } from 'react';
import { CircleHalf, type Icon } from '@phosphor-icons/react';
import { cx } from './cx';

export interface SettingsMenuItem {
  id: string;
  label: string;
  icon: Icon;
  onSelect: () => void;
}

interface SettingsMenuProps {
  id: string;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  items: SettingsMenuItem[];
  onClose: () => void;
  /** The element that opened the menu: clicks on it are not "outside". */
  anchor: React.RefObject<HTMLElement | null>;
}

const itemClass =
  'flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-ui-base text-text hover:bg-muted focus-visible:bg-muted';

export function SettingsMenu({
  id,
  darkMode,
  onToggleDarkMode,
  items,
  onClose,
  anchor,
}: SettingsMenuProps) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    root.current?.querySelector<HTMLElement>('[role^="menuitem"]')?.focus();
  }, []);

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      const target = event.target as Node;
      if (!root.current?.contains(target) && !anchor.current?.contains(target)) onClose();
    }
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [anchor, onClose]);

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key === 'Escape') {
      event.stopPropagation();
      onClose();
      return;
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    const nodes = Array.from(
      root.current?.querySelectorAll<HTMLElement>('[role^="menuitem"]') ?? [],
    );
    const at = nodes.indexOf(document.activeElement as HTMLElement);
    const step = event.key === 'ArrowDown' ? 1 : -1;
    nodes[(at + step + nodes.length) % nodes.length]?.focus();
  }

  return (
    <div
      ref={root}
      id={id}
      role="menu"
      aria-label="Settings"
      onKeyDown={onKeyDown}
      className="absolute bottom-0 left-full z-20 ml-2 w-56 rounded-card border border-border bg-card p-2 shadow-plan"
    >
      <button
        type="button"
        role="menuitemcheckbox"
        aria-checked={darkMode}
        onClick={onToggleDarkMode}
        className={itemClass}
      >
        <CircleHalf size={20} weight="fill" aria-hidden />
        <span className="flex-1">Dark Mode</span>
        <span
          aria-hidden
          className={cx(
            'relative h-5 w-9 rounded-full transition',
            darkMode ? 'bg-primary' : 'bg-muted',
          )}
        >
          <span
            className={cx(
              'absolute top-0.5 h-4 w-4 rounded-full bg-on-primary shadow-card transition-all',
              darkMode ? 'left-[18px]' : 'left-0.5',
            )}
          />
        </span>
      </button>
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          role="menuitem"
          onClick={() => {
            item.onSelect();
            onClose();
          }}
          className={itemClass}
        >
          <item.icon size={20} weight="fill" aria-hidden />
          {item.label}
        </button>
      ))}
    </div>
  );
}

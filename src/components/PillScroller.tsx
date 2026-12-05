import { useCallback, useEffect, useRef, useState } from 'react';
import { CaretLeft, CaretRight } from '@phosphor-icons/react';
import { cx } from './cx';
import { IconButton } from './IconButton';

interface PillScrollerProps<T extends string> {
  items: readonly T[];
  value: T;
  onChange: (value: T) => void;
  'aria-label': string;
}

/** Horizontal row of selectable pills with ‹ › arrows that scroll it. */
export function PillScroller<T extends string>({
  items,
  value,
  onChange,
  'aria-label': ariaLabel,
}: PillScrollerProps<T>) {
  const track = useRef<HTMLDivElement>(null);
  const [canBack, setCanBack] = useState(false);
  const [canForward, setCanForward] = useState(false);

  const update = useCallback(() => {
    const el = track.current;
    if (!el) return;
    setCanBack(el.scrollLeft > 0);
    setCanForward(el.scrollLeft + el.clientWidth < el.scrollWidth - 1);
  }, []);

  useEffect(() => {
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [update]);

  function scroll(direction: 1 | -1) {
    const el = track.current;
    if (!el) return;
    el.scrollBy({ left: direction * el.clientWidth * 0.6, behavior: 'smooth' });
  }

  return (
    <div className="flex h-12 items-center gap-1 rounded-full bg-muted p-1">
      <IconButton
        aria-label="Scroll left"
        tone={canBack ? 'surface' : 'plain'}
        size="sm"
        disabled={!canBack}
        onClick={() => scroll(-1)}
      >
        <CaretLeft size={18} aria-hidden />
      </IconButton>
      <div
        ref={track}
        role="group"
        aria-label={ariaLabel}
        onScroll={update}
        className="flex min-w-0 flex-1 gap-1 overflow-x-auto [scrollbar-width:none]"
      >
        {items.map((item) => {
          const selected = item === value;
          return (
            <button
              key={item}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(item)}
              className={cx(
                'h-control min-w-[120px] shrink-0 rounded-full px-5 text-ui-lg transition',
                selected
                  ? 'bg-segment-selected text-primary shadow-card'
                  : 'text-text hover:bg-card/60',
              )}
            >
              {item}
            </button>
          );
        })}
      </div>
      <IconButton
        aria-label="Scroll right"
        tone={canForward ? 'surface' : 'plain'}
        size="sm"
        disabled={!canForward}
        onClick={() => scroll(1)}
      >
        <CaretRight size={18} aria-hidden />
      </IconButton>
    </div>
  );
}

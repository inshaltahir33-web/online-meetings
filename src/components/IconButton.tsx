import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { cx } from './cx';

interface IconButtonProps extends Omit<ComponentPropsWithoutRef<'button'>, 'aria-label'> {
  'aria-label': string;
  /** tile: muted fill; surface: card fill (on the grey content area); plain: no fill. */
  tone?: 'tile' | 'surface' | 'plain';
  /** md: 44px; sm: control height, to sit in a row of buttons. */
  size?: 'md' | 'sm';
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { tone = 'tile', size = 'md', type = 'button', className, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cx(
        'inline-flex shrink-0 items-center justify-center rounded-full text-text transition hover:brightness-95 disabled:opacity-50',
        size === 'md' ? 'h-11 w-11' : 'h-control w-control',
        tone === 'tile' && 'bg-muted',
        tone === 'surface' && 'bg-card shadow-card',
        tone === 'plain' && 'hover:bg-muted hover:brightness-100',
        className,
      )}
      {...rest}
    />
  );
});

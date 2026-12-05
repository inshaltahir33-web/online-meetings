import type { ComponentPropsWithoutRef } from 'react';
import { cx } from './cx';

interface IconButtonProps extends Omit<ComponentPropsWithoutRef<'button'>, 'aria-label'> {
  'aria-label': string;
  tone?: 'tile' | 'plain';
}

export function IconButton({
  tone = 'tile',
  type = 'button',
  className,
  ...rest
}: IconButtonProps) {
  return (
    <button
      type={type}
      className={cx(
        'inline-flex h-11 w-11 items-center justify-center rounded-full text-text transition hover:brightness-95 disabled:opacity-50',
        tone === 'tile' ? 'bg-muted' : 'hover:bg-muted hover:brightness-100',
        className,
      )}
      {...rest}
    />
  );
}

import type { ComponentPropsWithoutRef } from 'react';
import { cx } from './cx';

/** Inline text-styled button, e.g. "Why we need access". */
export function TextLink({
  type = 'button',
  className,
  ...rest
}: ComponentPropsWithoutRef<'button'>) {
  return (
    <button
      type={type}
      className={cx('text-ui-base text-primary hover:underline', className)}
      {...rest}
    />
  );
}

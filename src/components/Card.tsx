import type { ComponentPropsWithoutRef } from 'react';
import { cx } from './cx';

interface CardProps extends ComponentPropsWithoutRef<'div'> {
  rainbow?: boolean;
}

export function Card({ rainbow = false, className, ...rest }: CardProps) {
  return (
    <div
      className={cx('rounded-card bg-card p-5 shadow-card', rainbow && 'rainbow-border', className)}
      {...rest}
    />
  );
}

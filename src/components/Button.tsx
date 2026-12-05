import type { ComponentPropsWithoutRef } from 'react';
import { cx } from './cx';

export type ButtonVariant = 'primary' | 'gold' | 'secondary' | 'danger-soft';

const variants: Record<ButtonVariant, string> = {
  primary:
    'bg-primary text-on-primary hover:brightness-95 disabled:bg-primary-disabled disabled:hover:brightness-100',
  gold: 'bg-accent text-on-accent hover:brightness-95 disabled:opacity-50',
  secondary: 'bg-muted text-text hover:brightness-95 disabled:opacity-50',
  'danger-soft': 'bg-danger-soft text-danger hover:brightness-95 disabled:opacity-50',
};

interface ButtonProps extends ComponentPropsWithoutRef<'button'> {
  variant?: ButtonVariant;
  fullWidth?: boolean;
}

export function Button({
  variant = 'primary',
  fullWidth = false,
  type = 'button',
  className,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cx(
        'inline-flex items-center justify-center gap-2 h-control shrink-0 rounded-full px-5 text-ui-base font-medium transition disabled:cursor-not-allowed',
        variants[variant],
        fullWidth && 'w-full',
        className,
      )}
      {...rest}
    />
  );
}

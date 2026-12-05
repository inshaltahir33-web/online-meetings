import type { ReactNode } from 'react';
import { cx } from './cx';

interface ChipProps {
  tone?: 'neutral' | 'danger';
  icon?: ReactNode;
  children: ReactNode;
}

export function Chip({ tone = 'neutral', icon, children }: ChipProps) {
  return (
    <span
      className={cx(
        'inline-flex w-fit self-start items-center gap-1.5 h-6 rounded-full px-2.5 text-ui-xs font-medium',
        tone === 'neutral' ? 'bg-muted text-text' : 'bg-danger-soft text-danger',
      )}
    >
      {icon}
      {children}
    </span>
  );
}

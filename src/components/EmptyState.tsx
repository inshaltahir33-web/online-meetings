import type { ReactNode } from 'react';
import { Button } from './Button';

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  text: string;
  /** card: light skeleton card with the icon in a round badge on top (To do, Reminders). circle: icon in a tinted circle. */
  illustration?: 'card' | 'circle';
  action?: { label: string; onClick: () => void };
  /** Extra content under the text, e.g. several buttons and a link. */
  children?: ReactNode;
}

function SkeletonCard({ icon }: { icon: ReactNode }) {
  return (
    <div className="relative mt-4 h-[104px] w-[172px]" aria-hidden>
      <div className="flex h-full flex-col rounded-2xl bg-card p-2 pt-2.5">
        <div className="flex justify-between">
          <span className="h-6 w-6 rounded-full bg-bg" />
          <span className="h-6 w-6 rounded-full bg-bg" />
        </div>
        <div className="mt-2.5 flex flex-col gap-1.5">
          <span className="h-2 w-full rounded-full bg-bg" />
          <span className="h-1 w-[100px] rounded-full bg-bg" />
        </div>
        <div className="mt-auto flex h-6 items-center justify-center rounded-full bg-bg">
          <span className="h-2 w-12 rounded-full bg-text" />
        </div>
      </div>
      <div className="absolute -top-4 left-1/2 flex h-[34px] w-[34px] -translate-x-1/2 items-center justify-center rounded-full bg-card text-text shadow-badge">
        {icon}
      </div>
    </div>
  );
}

function Circle({ icon }: { icon: ReactNode }) {
  return (
    <div
      className="flex h-[60px] w-[60px] items-center justify-center rounded-full bg-primary/10 text-primary"
      aria-hidden
    >
      {icon}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  text,
  illustration = 'card',
  action,
  children,
}: EmptyStateProps) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
      {illustration === 'card' ? <SkeletonCard icon={icon} /> : <Circle icon={icon} />}
      <h3 className="mt-6 text-ui-lg font-bold text-text">{title}</h3>
      <p className="mt-1.5 max-w-md text-ui-base text-secondary">{text}</p>
      {action && (
        <Button className="mt-5 min-w-[162px]" onClick={action.onClick}>
          {action.label}
        </Button>
      )}
      {children && <div className="mt-5 flex flex-col items-center gap-3">{children}</div>}
    </div>
  );
}

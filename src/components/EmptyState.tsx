import type { ReactNode } from 'react';
import { Button } from './Button';

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  text: string;
  action?: { label: string; onClick: () => void };
}

function SkeletonCard({ icon }: { icon: ReactNode }) {
  return (
    <div className="relative mt-5 h-[100px] w-[164px]" aria-hidden>
      <div className="flex h-full flex-col gap-2 rounded-2xl bg-card p-2 pt-3 shadow-card">
        <div className="flex justify-between">
          <span className="h-5 w-5 rounded-full bg-muted" />
          <span className="h-5 w-5 rounded-full bg-muted" />
        </div>
        <div className="flex flex-col gap-1">
          <span className="h-2 w-full rounded-full bg-muted" />
          <span className="h-1.5 w-2/3 rounded-full bg-muted" />
        </div>
        <div className="mt-auto flex h-[22px] items-center justify-center rounded-full bg-muted">
          <span className="h-2 w-12 rounded-full bg-text" />
        </div>
      </div>
      <div className="absolute -top-4 left-1/2 flex h-8 w-8 -translate-x-1/2 items-center justify-center rounded-full bg-card text-text shadow-card">
        {icon}
      </div>
    </div>
  );
}

export function EmptyState({ icon, title, text, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
      <SkeletonCard icon={icon} />
      <h3 className="mt-2 text-ui-lg font-semibold text-text">{title}</h3>
      <p className="max-w-md text-ui-base text-secondary">{text}</p>
      {action && <Button onClick={action.onClick}>{action.label}</Button>}
    </div>
  );
}

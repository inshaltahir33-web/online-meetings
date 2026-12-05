import type { ReactNode } from 'react';

/** Grey group label ("Today") over a responsive grid of cards. */
export function CardGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section aria-label={label} className="flex flex-col gap-2">
      <h2 className="text-ui-base text-secondary">{label}</h2>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-3">{children}</div>
    </section>
  );
}

/** Right-aligned row for a screen's main action, e.g. "New Task". */
export function ActionBar({ children }: { children: ReactNode }) {
  return <div className="flex justify-end gap-2">{children}</div>;
}

/** Placeholder cards while a list loads. */
export function CardSkeletonGrid({ label, count = 3 }: { label: string; count?: number }) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={label}
      className="mt-8 grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-3"
    >
      {Array.from({ length: count }, (_, i) => (
        <div
          key={i}
          className="h-[220px] animate-pulse rounded-card bg-muted motion-reduce:animate-none"
        />
      ))}
    </div>
  );
}

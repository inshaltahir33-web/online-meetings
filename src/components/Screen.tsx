import type { ReactNode } from 'react';

/** Page frame for every main screen: optional title, then vertically stacked sections. */
export function Screen({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <div className="flex min-h-full flex-col gap-3">
      {title && <h1 className="mb-3 text-title-screen text-text">{title}</h1>}
      {children}
    </div>
  );
}

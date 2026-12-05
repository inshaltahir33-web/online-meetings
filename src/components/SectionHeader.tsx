import type { ReactNode } from 'react';

/** Section title on the left, actions on the right. */
export function SectionHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex items-center gap-2">
      <h2 className="flex-1 text-title-sheet font-bold text-text">{title}</h2>
      {children}
    </div>
  );
}

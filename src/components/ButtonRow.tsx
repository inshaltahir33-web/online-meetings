import type { ReactNode } from 'react';

/** Buttons side by side with the standard gap. */
export function ButtonRow({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap justify-center gap-2">{children}</div>;
}

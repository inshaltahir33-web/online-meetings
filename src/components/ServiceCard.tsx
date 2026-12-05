import type { Icon } from '@phosphor-icons/react';
import { cx } from './cx';

export type ServiceTone = 'meet' | 'zoom' | 'teams';

const tones: Record<ServiceTone, string> = {
  meet: 'bg-service-meet/15 text-service-meet',
  zoom: 'bg-service-zoom/15 text-service-zoom',
  teams: 'bg-service-teams/15 text-service-teams',
};

interface ServiceCardProps {
  label: string;
  icon: Icon;
  tone: ServiceTone;
  onClick?: () => void;
}

/** Large clickable card with a soft tinted icon tile (generic icon, never a brand logo). */
export function ServiceCard({ label, icon: TileIcon, tone, onClick }: ServiceCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex flex-1 flex-col items-center gap-3 rounded-card bg-card px-4 pb-5 pt-3 shadow-card transition hover:brightness-[0.98]"
    >
      <span className={cx('flex h-12 w-12 items-center justify-center rounded-xl', tones[tone])}>
        <TileIcon size={24} weight="fill" aria-hidden />
      </span>
      <span className="text-ui-lg font-medium text-text">{label}</span>
    </button>
  );
}

/** Row of service cards with equal widths. */
export function ServiceCardRow({ children }: { children: React.ReactNode }) {
  return <div className="flex gap-2">{children}</div>;
}

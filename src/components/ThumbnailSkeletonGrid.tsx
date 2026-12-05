import { Image } from 'lucide-react';

/** Loading placeholder: 3-column grid of 16:9 grey tiles with an image icon. */
export function ThumbnailSkeletonGrid({ count = 6 }: { count?: number }) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading backgrounds"
      className="grid grid-cols-3 gap-2"
    >
      {Array.from({ length: count }, (_, i) => (
        <div
          key={i}
          className="flex aspect-video animate-pulse items-center justify-center rounded-card bg-muted text-secondary/50 motion-reduce:animate-none"
        >
          <Image size={36} strokeWidth={1.25} aria-hidden />
        </div>
      ))}
    </div>
  );
}

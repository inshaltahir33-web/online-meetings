import { Button } from './Button';
import { Card } from './Card';

export function ProPromoCard({ onUpgrade }: { onUpgrade?: () => void }) {
  return (
    <Card rainbow className="flex flex-col items-center gap-3 p-3 text-center">
      {/* placeholder collage until the real artwork is supplied */}
      <div className="grid h-20 w-full grid-cols-3 gap-1" aria-hidden>
        <span className="rounded-lg bg-muted" />
        <span className="rounded-lg bg-primary/20" />
        <span className="rounded-lg bg-muted" />
      </div>
      <h3 className="text-[15px] font-bold leading-snug text-text">
        Meet Smarter,
        <br />
        Look Better
      </h3>
      <Button variant="gold" fullWidth onClick={onUpgrade}>
        Upgrade to Pro
      </Button>
    </Card>
  );
}

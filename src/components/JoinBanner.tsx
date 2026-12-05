import { AppIcon } from './AppIcon';
import { Button } from './Button';
import { Card } from './Card';

/** "Ready to Join Your Meeting?" banner with the rainbow border. */
export function JoinBanner({ onJoin }: { onJoin?: () => void }) {
  return (
    <Card rainbow className="flex items-center gap-3 px-4 py-3.5">
      <AppIcon size={46} />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <h2 className="text-ui-lg font-semibold text-text">Ready to Join Your Meeting?</h2>
        <p className="text-ui-sm text-secondary">
          Enter your meeting link and connect instantly with just one click.
        </p>
      </div>
      <Button variant="gold" className="h-11 px-5 text-ui-lg" onClick={onJoin}>
        Join Meeting
      </Button>
    </Card>
  );
}

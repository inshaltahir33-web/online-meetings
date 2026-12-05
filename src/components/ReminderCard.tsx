import { Bell, BellRinging, Clock } from '@phosphor-icons/react';
import { formatChipDate, formatTaskTime } from '../../core/tasks';
import { snoozedUntilLabel, type Reminder } from '../../core/reminders';
import { Button } from './Button';
import { Card } from './Card';
import { Chip } from './Chip';
import { cx } from './cx';
import { OverflowMenu } from './OverflowMenu';
import { Switch } from './Switch';

interface ReminderCardProps {
  reminder: Reminder;
  onToggleEnabled: (enabled: boolean) => void;
  onEdit: () => void;
  onDelete: () => void;
}

export function ReminderCard({ reminder, onToggleEnabled, onEdit, onDelete }: ReminderCardProps) {
  const snoozed = snoozedUntilLabel(reminder);
  return (
    <Card className="flex flex-col gap-3 p-3">
      <div className="flex items-center justify-between gap-2">
        <span
          className="flex h-11 w-11 items-center justify-center rounded-full bg-muted text-text"
          aria-hidden
        >
          <BellRinging size={20} weight="fill" />
        </span>
        <div className="flex items-center gap-2">
          <Switch
            aria-label={`${reminder.enabled ? 'Disable' : 'Enable'} ${reminder.title}`}
            checked={reminder.enabled}
            onChange={onToggleEnabled}
          />
          <OverflowMenu
            aria-label={`More actions for ${reminder.title}`}
            items={[
              { label: 'Edit', onSelect: onEdit },
              { label: 'Delete', onSelect: onDelete, tone: 'danger' },
            ]}
          />
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5">
        <Chip>{formatChipDate(reminder.fireAt)}</Chip>
        <Chip icon={<Clock size={14} aria-hidden />}>{formatTaskTime(reminder.fireAt)}</Chip>
        {snoozed && <Chip icon={<Bell size={14} aria-hidden />}>{snoozed}</Chip>}
      </div>
      <div className={cx('flex min-h-[52px] flex-col gap-1', !reminder.enabled && 'opacity-60')}>
        <h3 className="break-words text-ui-lg font-semibold text-text">{reminder.title}</h3>
        {reminder.notes && (
          <p className="line-clamp-2 break-words text-ui-base text-secondary">{reminder.notes}</p>
        )}
      </div>
      <Button fullWidth className="mt-auto" onClick={onEdit}>
        Edit
      </Button>
    </Card>
  );
}

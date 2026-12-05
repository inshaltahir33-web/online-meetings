import { Clock, ListChecks } from '@phosphor-icons/react';
import { formatChipDate, formatTaskTime, type Task } from '../../core/tasks';
import { Button } from './Button';
import { Card } from './Card';
import { Chip } from './Chip';
import { cx } from './cx';
import { OverflowMenu } from './OverflowMenu';

interface TaskCardProps {
  task: Task;
  onToggleComplete: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

export function TaskCard({ task, onToggleComplete, onEdit, onDelete }: TaskCardProps) {
  const done = task.completed;
  return (
    <Card className="flex flex-col gap-3 p-3">
      <div className="flex items-center justify-between">
        <span
          className="flex h-11 w-11 items-center justify-center rounded-full bg-muted text-text"
          aria-hidden
        >
          <ListChecks size={20} weight="fill" />
        </span>
        <OverflowMenu
          aria-label={`More actions for ${task.title}`}
          items={[
            { label: 'Edit', onSelect: onEdit },
            { label: 'Delete', onSelect: onDelete, tone: 'danger' },
          ]}
        />
      </div>
      {task.dueAt !== null && (
        <div className="flex flex-wrap gap-1.5">
          <Chip>{formatChipDate(task.dueAt)}</Chip>
          <Chip icon={<Clock size={14} aria-hidden />}>{formatTaskTime(task.dueAt)}</Chip>
        </div>
      )}
      <div className="flex min-h-[52px] flex-col gap-1">
        <h3
          className={cx(
            'break-words text-ui-lg font-semibold',
            done ? 'text-secondary line-through' : 'text-text',
          )}
        >
          {task.title}
        </h3>
        {task.notes && (
          <p
            className={cx(
              'line-clamp-2 break-words text-ui-base text-secondary',
              done && 'line-through',
            )}
          >
            {task.notes}
          </p>
        )}
      </div>
      <Button
        fullWidth
        variant={done ? 'danger-soft' : 'primary'}
        className="mt-auto"
        onClick={onToggleComplete}
      >
        {done ? 'Remove from completed' : 'Mark as completed'}
      </Button>
    </Card>
  );
}

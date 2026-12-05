import { useEffect, useMemo, useState } from 'react';
import { BellRinging, WarningCircle } from '@phosphor-icons/react';
import { groupReminders, type Reminder, type ReminderInput } from '../../../core/reminders';
import { Button } from '../../components/Button';
import { ActionBar, CardGroup, CardSkeletonGrid } from '../../components/CardGroup';
import { EmptyState } from '../../components/EmptyState';
import { ReminderCard } from '../../components/ReminderCard';
import { ReminderSheet } from '../../components/ReminderSheet';
import { Screen } from '../../components/Screen';
import { Toast, ToastViewport } from '../../components/Toast';
import { useRemindersStore } from '../../store/remindersStore';

const TOAST_MS = 5000;

export function Reminders() {
  const { status, reminders, load, create, update, setEnabled, remove, watch } =
    useRemindersStore();
  const [sheet, setSheet] = useState<{ open: boolean; reminder: Reminder | null; key: number }>({
    open: false,
    reminder: null,
    key: 0,
  });
  const [error, setError] = useState<number | null>(null);

  useEffect(() => {
    void load();
    return watch();
  }, [load, watch]);

  useEffect(() => {
    if (error === null) return;
    const timer = setTimeout(() => setError(null), TOAST_MS);
    return () => clearTimeout(timer);
  }, [error]);

  const groups = useMemo(() => groupReminders(reminders, new Date().getTime()), [reminders]);

  const run = (action: Promise<void>) => action.catch(() => setError((n) => (n ?? 0) + 1));
  const openSheet = (reminder: Reminder | null) =>
    setSheet((s) => ({ open: true, reminder, key: s.key + 1 }));
  const closeSheet = () => setSheet((s) => ({ ...s, open: false }));
  const submit = (input: ReminderInput) =>
    sheet.reminder ? update(sheet.reminder.id, input) : create(input);

  function body() {
    if (status === 'loading') return <CardSkeletonGrid label="Loading reminders" />;
    if (status === 'error') {
      return (
        <EmptyState
          illustration="circle"
          icon={<WarningCircle size={28} weight="fill" />}
          title="Couldn't load reminders"
          text="Something went wrong while reading your reminders."
          action={{ label: 'Try again', onClick: () => void load() }}
        />
      );
    }
    if (groups.length === 0) {
      return (
        <EmptyState
          icon={<BellRinging size={18} weight="fill" />}
          title="No Reminders"
          text="You have no reminders yet. Create one to get started."
          action={{ label: 'New Reminder', onClick: () => openSheet(null) }}
        />
      );
    }
    return (
      <>
        <ActionBar>
          <Button className="min-w-[132px]" onClick={() => openSheet(null)}>
            New Reminder
          </Button>
        </ActionBar>
        {groups.map((group) => (
          <CardGroup key={group.label} label={group.label}>
            {group.reminders.map((reminder) => (
              <ReminderCard
                key={reminder.id}
                reminder={reminder}
                onToggleEnabled={(enabled) => void run(setEnabled(reminder.id, enabled))}
                onEdit={() => openSheet(reminder)}
                onDelete={() => void run(remove(reminder.id))}
              />
            ))}
          </CardGroup>
        ))}
      </>
    );
  }

  return (
    <Screen title="Reminders">
      {body()}
      <ReminderSheet
        key={sheet.key}
        open={sheet.open}
        reminder={sheet.reminder}
        onClose={closeSheet}
        onSubmit={submit}
      />
      {error !== null && (
        <ToastViewport>
          <Toast key={error} message="Something went wrong. Try again." />
        </ToastViewport>
      )}
    </Screen>
  );
}

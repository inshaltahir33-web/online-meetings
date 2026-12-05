import { BellRinging } from '@phosphor-icons/react';
import { EmptyState } from '../../components/EmptyState';
import { Screen } from '../../components/Screen';

export function Reminders() {
  return (
    <Screen title="Reminders">
      <EmptyState
        icon={<BellRinging size={18} weight="fill" />}
        title="No Reminders"
        text="You have no reminders yet. Create one to get started."
        action={{ label: 'New Reminder', onClick: () => undefined }}
      />
    </Screen>
  );
}

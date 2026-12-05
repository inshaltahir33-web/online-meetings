import { useState } from 'react';
import { CheckCircle, ListChecks } from '@phosphor-icons/react';
import { EmptyState } from '../../components/EmptyState';
import { Screen } from '../../components/Screen';
import { SegmentedControl } from '../../components/SegmentedControl';

const TABS = [
  { value: 'all', label: 'All Task' },
  { value: 'completed', label: 'Completed' },
] as const;

type Tab = (typeof TABS)[number]['value'];

export function Todo() {
  const [tab, setTab] = useState<Tab>('all');

  return (
    <Screen>
      <SegmentedControl aria-label="Task filter" options={TABS} value={tab} onChange={setTab} />
      {tab === 'all' ? (
        <EmptyState
          icon={<ListChecks size={18} weight="fill" />}
          title="No Tasks"
          text="You have no tasks yet. Create one to get started."
          action={{ label: 'New Task', onClick: () => undefined }}
        />
      ) : (
        <EmptyState
          icon={<CheckCircle size={18} weight="fill" />}
          title="No Completed Tasks"
          text="Tasks you mark as completed will show up here."
        />
      )}
    </Screen>
  );
}

import { useState } from 'react';
import {
  ArrowClockwise,
  CalendarDots,
  Plus,
  UsersThree,
  VideoCamera,
  VideoConference,
} from '@phosphor-icons/react';
import { Button } from '../../components/Button';
import { ButtonRow } from '../../components/ButtonRow';
import { EmptyState } from '../../components/EmptyState';
import { IconButton } from '../../components/IconButton';
import { Screen } from '../../components/Screen';
import { SectionHeader } from '../../components/SectionHeader';
import { Select } from '../../components/Select';
import { ServiceCard, ServiceCardRow } from '../../components/ServiceCard';
import { TextLink } from '../../components/TextLink';

const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'google', label: 'Google' },
  { value: 'microsoft', label: 'Microsoft' },
  { value: 'zoom', label: 'Zoom' },
] as const;

type Filter = (typeof FILTERS)[number]['value'];

export function JoinMeetings() {
  const [filter, setFilter] = useState<Filter>('all');

  return (
    <Screen title="Join Meetings">
      <ServiceCardRow>
        <ServiceCard label="Google Meet" icon={VideoConference} tone="meet" />
        <ServiceCard label="Zoom Meetings" icon={VideoCamera} tone="zoom" />
        <ServiceCard label="Microsoft Teams" icon={UsersThree} tone="teams" />
      </ServiceCardRow>
      <SectionHeader title="Schedule">
        <Button>
          <Plus size={16} weight="bold" aria-hidden />
          Schedule Meeting
        </Button>
        <IconButton aria-label="Refresh" tone="surface" size="sm">
          <ArrowClockwise size={20} aria-hidden />
        </IconButton>
        <Select
          aria-label="Filter by calendar"
          options={FILTERS}
          value={filter}
          onChange={setFilter}
        />
      </SectionHeader>
      <EmptyState
        illustration="circle"
        icon={<CalendarDots size={30} weight="fill" />}
        title="Connect Your Calendar"
        text="Connect Google, Microsoft or Zoom to see your upcoming meetings here."
      >
        <ButtonRow>
          <Button>Connect Google</Button>
          <Button>Connect Microsoft</Button>
          <Button>Connect Zoom</Button>
        </ButtonRow>
        <TextLink>Why we need access</TextLink>
      </EmptyState>
    </Screen>
  );
}

import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import type { Reminder, ReminderInput } from '../../../core/reminders';
import type { PreloadApi } from '../../../electron/preload';
import { useRemindersStore } from '../../store/remindersStore';
import { Reminders } from './Reminders';

const base = (id: string, overrides: Partial<Reminder> = {}): Reminder => ({
  id,
  title: id,
  fireAt: new Date(2099, 0, 1, 22).getTime(),
  repeat: 'never',
  alertOffsetMin: 0,
  snoozeMin: 10,
  notes: '',
  enabled: true,
  snoozedUntil: null,
  lastFiredAt: null,
  anchorDay: 1,
  createdAt: 0,
  ...overrides,
});

function installFakeApi(initial: Reminder[] = [], failList = false) {
  let items = [...initial];
  const find = (id: string) => items.find((r) => r.id === id);
  const fake: PreloadApi['reminders'] = {
    list: async () => {
      if (failList) throw new Error('boom');
      return items;
    },
    create: async (input: ReminderInput) => {
      const r = base(`r${items.length + 1}`, { ...input });
      items = [...items, r];
      return r;
    },
    update: async (id, input) => {
      const r = find(id);
      if (!r) return null;
      const next = { ...r, ...input };
      items = items.map((x) => (x.id === id ? next : x));
      return next;
    },
    setEnabled: async (id, enabled) => {
      const r = find(id);
      if (!r) return null;
      const next = { ...r, enabled };
      items = items.map((x) => (x.id === id ? next : x));
      return next;
    },
    remove: async (id) => {
      items = items.filter((x) => x.id !== id);
      return true;
    },
    onChanged: () => () => undefined,
  };
  window.api = { reminders: fake } as PreloadApi;
}

describe('Reminders screen', () => {
  beforeEach(() => useRemindersStore.setState({ status: 'loading', reminders: [] }));

  it('shows the loading state, then the empty state', async () => {
    installFakeApi();
    render(<Reminders />);
    expect(screen.getByRole('status', { name: 'Loading reminders' })).toBeInTheDocument();
    expect(await screen.findByText('No Reminders')).toBeInTheDocument();
  });

  it('shows an error state with retry', async () => {
    installFakeApi([], true);
    render(<Reminders />);
    expect(await screen.findByText("Couldn't load reminders")).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  it('groups into Upcoming and Past', async () => {
    installFakeApi([base('soon'), base('old', { fireAt: new Date(2020, 0, 1, 9).getTime() })]);
    render(<Reminders />);
    const upcoming = await screen.findByRole('region', { name: 'Upcoming' });
    expect(within(upcoming).getByRole('heading', { name: 'soon' })).toBeInTheDocument();
    const past = screen.getByRole('region', { name: 'Past' });
    expect(within(past).getByRole('heading', { name: 'old' })).toBeInTheDocument();
  });

  it('shows a snoozed reminder in Upcoming with a "Snoozed until" chip', async () => {
    const snoozedUntil = new Date(2020, 0, 1, 21, 30).getTime();
    installFakeApi([
      base('plain'),
      base('napping', { fireAt: new Date(2020, 0, 1, 21, 20).getTime(), snoozedUntil }),
    ]);
    render(<Reminders />);
    const upcoming = await screen.findByRole('region', { name: 'Upcoming' });
    expect(within(upcoming).getByRole('heading', { name: 'napping' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Past' })).not.toBeInTheDocument();
    expect(within(upcoming).getAllByText('Snoozed until 09:30 PM')).toHaveLength(1);
  });

  it('adds a reminder with the fields in the specified order', async () => {
    installFakeApi();
    const user = userEvent.setup();
    render(<Reminders />);
    await user.click(await screen.findByRole('button', { name: 'New Reminder' }));
    const sheet = screen.getByRole('dialog', { name: 'New Reminder' });
    const labels = within(sheet)
      .getAllByText(/^(Reminder Title|Date|Time|Repeat|Alert Time|Snooze For|Notes)$/)
      .map((el) => el.textContent);
    expect(labels).toEqual([
      'Reminder Title',
      'Date',
      'Time',
      'Repeat',
      'Alert Time',
      'Snooze For',
      'Notes',
    ]);
    expect(
      within(sheet).getByText('Add a meeting link to the notes to join from the alert.'),
    ).toBeInTheDocument();

    await user.type(within(sheet).getByLabelText('Reminder Title'), 'Shopping Time');
    await user.click(within(sheet).getByRole('button', { name: 'Add Reminder' }));
    expect(await screen.findByRole('heading', { name: 'Shopping Time' })).toBeInTheDocument();
  });

  it('toggles a reminder off and deletes it', async () => {
    installFakeApi([base('a')]);
    const user = userEvent.setup();
    render(<Reminders />);
    await user.click(await screen.findByRole('switch', { name: 'Disable a' }));
    expect(await screen.findByRole('switch', { name: 'Enable a' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'More actions for a' }));
    await user.click(screen.getByRole('menuitem', { name: 'Delete' }));
    expect(await screen.findByText('No Reminders')).toBeInTheDocument();
  });
});

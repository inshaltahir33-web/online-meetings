import { describe, expect, it, vi } from 'vitest';
import type { Reminder } from '../../core/reminders';
import type { RemindersApi } from '../../electron/preload';
import { createRemindersStore } from './remindersStore';

const reminder = (id: string, overrides: Partial<Reminder> = {}): Reminder => ({
  id,
  title: id,
  fireAt: 0,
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

function fakeApi(overrides: Partial<RemindersApi> = {}): RemindersApi {
  return {
    list: vi.fn().mockResolvedValue([reminder('a')]),
    create: vi.fn().mockResolvedValue(reminder('b')),
    update: vi.fn().mockResolvedValue(reminder('a', { title: 'New' })),
    setEnabled: vi.fn().mockResolvedValue(reminder('a', { enabled: false })),
    remove: vi.fn().mockResolvedValue(true),
    onChanged: vi.fn().mockReturnValue(() => undefined),
    ...overrides,
  };
}

describe('reminders store', () => {
  it('starts loading, then holds the reminders', async () => {
    const store = createRemindersStore(fakeApi());
    expect(store.getState().status).toBe('loading');
    await store.getState().load();
    expect(store.getState()).toMatchObject({ status: 'ready', reminders: [{ id: 'a' }] });
  });

  it('reports an error when loading fails', async () => {
    const store = createRemindersStore(
      fakeApi({ list: vi.fn().mockRejectedValue(new Error('x')) }),
    );
    await store.getState().load();
    expect(store.getState().status).toBe('error');
  });

  it('a quiet load does not show the loading state', async () => {
    const store = createRemindersStore(fakeApi());
    await store.getState().load();
    const seen: string[] = [];
    store.subscribe((s) => seen.push(s.status));
    await store.getState().load(true);
    expect(seen).not.toContain('loading');
  });

  it('adds, updates, toggles and removes', async () => {
    const store = createRemindersStore(fakeApi());
    await store.getState().load();
    await store.getState().create({
      title: 'b',
      fireAt: 0,
      repeat: 'never',
      alertOffsetMin: 0,
      snoozeMin: 10,
      notes: '',
    });
    expect(store.getState().reminders.map((r) => r.id)).toEqual(['a', 'b']);
    await store.getState().setEnabled('a', false);
    expect(store.getState().reminders[0]?.enabled).toBe(false);
    await store.getState().remove('b');
    expect(store.getState().reminders.map((r) => r.id)).toEqual(['a']);
  });

  it('reloads quietly when the main process reports a change', async () => {
    let notify: () => void = () => undefined;
    const list = vi.fn().mockResolvedValue([reminder('a')]);
    const store = createRemindersStore(
      fakeApi({
        list,
        onChanged: (cb) => {
          notify = cb;
          return () => undefined;
        },
      }),
    );
    store.getState().watch();
    notify();
    await vi.waitFor(() => expect(list).toHaveBeenCalledTimes(1));
  });
});

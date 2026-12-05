import { describe, expect, it, vi } from 'vitest';
import type { Task } from '../../core/tasks';
import type { TasksApi } from '../../electron/preload';
import { createTasksStore } from './tasksStore';

const task = (id: string, overrides: Partial<Task> = {}): Task => ({
  id,
  title: id,
  dueAt: null,
  notes: '',
  completed: false,
  completedAt: null,
  createdAt: 0,
  ...overrides,
});

function fakeApi(overrides: Partial<TasksApi> = {}): TasksApi {
  return {
    list: vi.fn().mockResolvedValue([task('a')]),
    create: vi.fn().mockResolvedValue(task('b')),
    update: vi.fn().mockResolvedValue(task('a', { title: 'New' })),
    complete: vi.fn().mockResolvedValue(task('a', { completed: true })),
    uncomplete: vi.fn().mockResolvedValue(task('a')),
    remove: vi.fn().mockResolvedValue(true),
    ...overrides,
  };
}

describe('tasks store', () => {
  it('starts loading, then holds the tasks', async () => {
    const store = createTasksStore(fakeApi());
    expect(store.getState().status).toBe('loading');
    await store.getState().load();
    expect(store.getState()).toMatchObject({ status: 'ready', tasks: [task('a')] });
  });

  it('reports a failed load as an error', async () => {
    const store = createTasksStore(fakeApi({ list: vi.fn().mockRejectedValue(new Error('x')) }));
    await store.getState().load();
    expect(store.getState().status).toBe('error');
  });

  it('applies create, update, complete, uncomplete and remove', async () => {
    const store = createTasksStore(fakeApi());
    const s = () => store.getState();
    await s().load();
    await s().create({ title: 'b', dueAt: null, notes: '' });
    expect(s().tasks.map((t) => t.id)).toEqual(['a', 'b']);
    await s().update('a', { title: 'New', dueAt: null, notes: '' });
    expect(s().tasks[0]?.title).toBe('New');
    await s().complete('a');
    expect(s().tasks[0]?.completed).toBe(true);
    await s().uncomplete('a');
    expect(s().tasks[0]?.completed).toBe(false);
    await s().remove('a');
    expect(s().tasks.map((t) => t.id)).toEqual(['b']);
  });
});

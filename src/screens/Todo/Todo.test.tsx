import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Task, TaskInput } from '../../../core/tasks';
import type { PreloadApi } from '../../../electron/preload';
import { useTasksStore } from '../../store/tasksStore';
import { Todo } from './Todo';

/** In-memory stand-in for the main-process tasks API. */
function installFakeApi(initial: Task[] = []) {
  let tasks = [...initial];
  const save = (task: Task) => {
    tasks = tasks.map((t) => (t.id === task.id ? task : t));
    return task;
  };
  const find = (id: string) => tasks.find((t) => t.id === id);
  const fake: PreloadApi['tasks'] = {
    list: async () => tasks,
    create: async (input: TaskInput) => {
      const task: Task = {
        id: `t${tasks.length + 1}`,
        ...input,
        completed: false,
        completedAt: null,
        createdAt: Date.now(),
      };
      tasks = [...tasks, task];
      return task;
    },
    update: async (id, input) => {
      const t = find(id);
      return t ? save({ ...t, ...input }) : null;
    },
    complete: async (id) => {
      const t = find(id);
      return t ? save({ ...t, completed: true, completedAt: Date.now() }) : null;
    },
    uncomplete: async (id) => {
      const t = find(id);
      return t ? save({ ...t, completed: false, completedAt: null }) : null;
    },
    remove: async (id) => {
      const before = tasks.length;
      tasks = tasks.filter((t) => t.id !== id);
      return tasks.length < before;
    },
  };
  window.api = { tasks: fake } as PreloadApi;
}

describe('Todo screen', () => {
  beforeEach(() => useTasksStore.setState({ status: 'loading', tasks: [] }));
  afterEach(() => vi.useRealTimers());

  it('adds a task from the New Task sheet', async () => {
    installFakeApi();
    const user = userEvent.setup();
    render(<Todo />);

    await user.click(await screen.findByRole('button', { name: 'New Task' }));
    const sheet = screen.getByRole('dialog', { name: 'New Task' });
    const add = within(sheet).getByRole('button', { name: 'Add Task' });
    expect(add).toBeDisabled();

    await user.type(within(sheet).getByLabelText('Title'), 'Tata Bye Bye');
    await user.type(within(sheet).getByLabelText('Add Date'), '14/12/2026');
    await user.type(within(sheet).getByLabelText('Notes'), 'Remind me');
    expect(add).toBeEnabled();
    await user.click(add);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Tata Bye Bye' })).toBeInTheDocument();
    const group = screen.getByRole('region', { name: '14 Dec 2026' });
    expect(within(group).getByText('14 Dec 2026', { selector: 'span' })).toBeInTheDocument();
    expect(screen.getByText('Remind me')).toBeInTheDocument();
  });

  it('blocks Add Task while the typed date is not real', async () => {
    installFakeApi();
    const user = userEvent.setup();
    render(<Todo />);
    await user.click(await screen.findByRole('button', { name: 'New Task' }));
    await user.type(screen.getByLabelText('Title'), 'A');
    await user.type(screen.getByLabelText('Add Date'), '31/02/2026');
    expect(screen.getByRole('button', { name: 'Add Task' })).toBeDisabled();
    expect(screen.getByText('Enter a date as dd/mm/yyyy.')).toBeInTheDocument();
  });

  it('completes a task, offers Undo, and Undo restores it', async () => {
    installFakeApi([
      {
        id: 't1',
        title: 'Call Sam',
        dueAt: null,
        notes: '',
        completed: false,
        completedAt: null,
        createdAt: 0,
      },
    ]);
    const user = userEvent.setup();
    render(<Todo />);

    await user.click(await screen.findByRole('button', { name: 'Mark as completed' }));
    expect(await screen.findByText('Task completed')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Call Sam' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(await screen.findByRole('heading', { name: 'Call Sam' })).toBeInTheDocument();
    expect(screen.queryByText('Task completed')).not.toBeInTheDocument();
  });

  it('hides the completed toast after 5 seconds', async () => {
    installFakeApi([
      {
        id: 't1',
        title: 'A',
        dueAt: null,
        notes: '',
        completed: false,
        completedAt: null,
        createdAt: 0,
      },
    ]);
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<Todo />);
    await user.click(await screen.findByRole('button', { name: 'Mark as completed' }));
    expect(await screen.findByText('Task completed')).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(5000));
    expect(screen.queryByText('Task completed')).not.toBeInTheDocument();
  });

  it('shows completed tasks struck through with Remove from completed', async () => {
    installFakeApi([
      {
        id: 't1',
        title: 'Done thing',
        dueAt: null,
        notes: 'note',
        completed: true,
        completedAt: 1,
        createdAt: 0,
      },
    ]);
    const user = userEvent.setup();
    render(<Todo />);
    await user.click(screen.getByRole('radio', { name: 'Completed' }));
    expect(await screen.findByRole('heading', { name: 'Done thing' })).toHaveClass('line-through');
    await user.click(screen.getByRole('button', { name: 'Remove from completed' }));
    expect(await screen.findByText('No Completed Tasks')).toBeInTheDocument();
  });

  it('edits and deletes through the ⋮ menu', async () => {
    installFakeApi([
      {
        id: 't1',
        title: 'Old',
        dueAt: null,
        notes: '',
        completed: false,
        completedAt: null,
        createdAt: 0,
      },
    ]);
    const user = userEvent.setup();
    render(<Todo />);

    await user.click(await screen.findByRole('button', { name: 'More actions for Old' }));
    await user.click(screen.getByRole('menuitem', { name: 'Edit' }));
    const title = screen.getByLabelText('Title');
    await user.clear(title);
    await user.type(title, 'New');
    await user.click(screen.getByRole('button', { name: 'Save Task' }));
    expect(await screen.findByRole('heading', { name: 'New' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'More actions for New' }));
    await user.click(screen.getByRole('menuitem', { name: 'Delete' }));
    expect(await screen.findByText('No Tasks')).toBeInTheDocument();
  });

  it('shows an error with a retry when loading fails', async () => {
    window.api = {
      tasks: { list: () => Promise.reject(new Error('db')) },
    } as unknown as PreloadApi;
    render(<Todo />);
    expect(await screen.findByText("Couldn't load tasks")).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });
});

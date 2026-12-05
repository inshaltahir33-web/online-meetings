import Database from 'better-sqlite3';
import { beforeEach, describe, expect, it } from 'vitest';
import { createTasksRepo, migrateTasks, type TasksRepo } from './tasksRepo';

let db: Database.Database;
let repo: TasksRepo;
let clock: number;
let nextId: number;

beforeEach(() => {
  db = new Database(':memory:');
  migrateTasks(db);
  clock = 1000;
  nextId = 0;
  repo = createTasksRepo(db, {
    now: () => clock,
    newId: () => `t${++nextId}`,
  });
});

describe('tasks repository', () => {
  it('creates and lists tasks', () => {
    const created = repo.create({ title: 'Call', dueAt: 5000, notes: 'n' });
    expect(created).toEqual({
      id: 't1',
      title: 'Call',
      dueAt: 5000,
      notes: 'n',
      completed: false,
      completedAt: null,
      createdAt: 1000,
    });
    repo.create({ title: 'No date', dueAt: null, notes: '' });
    expect(repo.list().map((t) => t.id)).toEqual(['t1', 't2']);
  });

  it('updates title, due time and notes', () => {
    repo.create({ title: 'Old', dueAt: 1, notes: '' });
    const updated = repo.update('t1', { title: 'New', dueAt: null, notes: 'x' });
    expect(updated).toMatchObject({ title: 'New', dueAt: null, notes: 'x' });
    expect(repo.update('missing', { title: 'A', dueAt: null, notes: '' })).toBeNull();
  });

  it('completes and uncompletes', () => {
    repo.create({ title: 'A', dueAt: null, notes: '' });
    clock = 2000;
    expect(repo.complete('t1')).toMatchObject({ completed: true, completedAt: 2000 });
    expect(repo.uncomplete('t1')).toMatchObject({ completed: false, completedAt: null });
    expect(repo.complete('missing')).toBeNull();
  });

  it('deletes', () => {
    repo.create({ title: 'A', dueAt: null, notes: '' });
    expect(repo.remove('t1')).toBe(true);
    expect(repo.remove('t1')).toBe(false);
    expect(repo.list()).toEqual([]);
  });

  it('lists only open tasks with a due time as notification items', () => {
    repo.create({ title: 'Open', dueAt: 5000, notes: 'body' });
    repo.create({ title: 'Undated', dueAt: null, notes: '' });
    repo.create({ title: 'Done', dueAt: 6000, notes: '' });
    repo.complete('t3');
    expect(repo.scheduled()).toEqual([{ key: 'task:t1', at: 5000, title: 'Open', body: 'body' }]);
  });

  it('migrating twice keeps the data', () => {
    repo.create({ title: 'A', dueAt: null, notes: '' });
    migrateTasks(db);
    expect(repo.list()).toHaveLength(1);
  });
});

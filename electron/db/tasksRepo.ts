import type Database from 'better-sqlite3';
import type { ScheduledItem } from '../../core/schedule';
import type { Task, TaskInput } from '../../core/tasks';

interface TaskRow {
  id: string;
  title: string;
  due_at: number | null;
  notes: string | null;
  completed: number;
  completed_at: number | null;
  created_at: number;
}

export interface TasksRepo {
  list: () => Task[];
  create: (input: TaskInput) => Task;
  update: (id: string, input: TaskInput) => Task | null;
  complete: (id: string) => Task | null;
  uncomplete: (id: string) => Task | null;
  remove: (id: string) => boolean;
  /** Open tasks with a due time, for the notification scheduler. */
  scheduled: () => ScheduledItem[];
}

/** Schema from docs/spec/08-data-model.md. */
export function migrateTasks(db: Database.Database): void {
  db.exec(`CREATE TABLE IF NOT EXISTS tasks (
    id TEXT PRIMARY KEY, title TEXT NOT NULL, due_at INTEGER, notes TEXT,
    completed INTEGER DEFAULT 0, completed_at INTEGER, created_at INTEGER)`);
}

function toTask(row: TaskRow): Task {
  return {
    id: row.id,
    title: row.title,
    dueAt: row.due_at,
    notes: row.notes ?? '',
    completed: row.completed === 1,
    completedAt: row.completed_at,
    createdAt: row.created_at,
  };
}

export function createTasksRepo(
  db: Database.Database,
  deps: { now: () => number; newId: () => string },
): TasksRepo {
  const getStmt = db.prepare<[string], TaskRow>('SELECT * FROM tasks WHERE id = ?');
  const get = (id: string) => {
    const row = getStmt.get(id);
    return row ? toTask(row) : null;
  };
  const changed = (result: Database.RunResult, id: string) => (result.changes ? get(id) : null);

  return {
    list: () =>
      db.prepare<[], TaskRow>('SELECT * FROM tasks ORDER BY created_at, rowid').all().map(toTask),
    create: (input) => {
      const id = deps.newId();
      db.prepare(
        'INSERT INTO tasks (id, title, due_at, notes, completed, completed_at, created_at) VALUES (?, ?, ?, ?, 0, NULL, ?)',
      ).run(id, input.title, input.dueAt, input.notes, deps.now());
      const task = get(id);
      if (!task) throw new Error('Task insert failed');
      return task;
    },
    update: (id, input) =>
      changed(
        db
          .prepare('UPDATE tasks SET title = ?, due_at = ?, notes = ? WHERE id = ?')
          .run(input.title, input.dueAt, input.notes, id),
        id,
      ),
    complete: (id) =>
      changed(
        db
          .prepare('UPDATE tasks SET completed = 1, completed_at = ? WHERE id = ?')
          .run(deps.now(), id),
        id,
      ),
    uncomplete: (id) =>
      changed(
        db.prepare('UPDATE tasks SET completed = 0, completed_at = NULL WHERE id = ?').run(id),
        id,
      ),
    remove: (id) => db.prepare('DELETE FROM tasks WHERE id = ?').run(id).changes > 0,
    scheduled: () =>
      db
        .prepare<[], TaskRow>(
          'SELECT * FROM tasks WHERE completed = 0 AND due_at IS NOT NULL ORDER BY due_at',
        )
        .all()
        .map((row) => ({
          key: `task:${row.id}`,
          at: row.due_at ?? 0,
          title: row.title,
          body: row.notes ?? '',
        })),
  };
}

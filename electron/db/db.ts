import Database from 'better-sqlite3';
import path from 'node:path';
import { app } from 'electron';
import { migrateReminders } from './remindersRepo';
import { migrateTasks } from './tasksRepo';

let db: Database.Database | null = null;

export function openDb(): Database.Database {
  if (db) return db;
  db = new Database(path.join(app.getPath('userData'), 'online-meetings.db'));
  db.pragma('journal_mode = WAL');
  db.exec(`CREATE TABLE IF NOT EXISTS settings (
    key   TEXT PRIMARY KEY,
    value TEXT NOT NULL
  )`);
  migrateTasks(db);
  migrateReminders(db);
  return db;
}

export function setSetting(key: string, value: string): void {
  openDb()
    .prepare(
      'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    )
    .run(key, value);
}

export function getSetting(key: string): string | null {
  const row = openDb().prepare('SELECT value FROM settings WHERE key = ?').get(key) as
    { value: string } | undefined;
  return row?.value ?? null;
}

export function closeDb(): void {
  db?.close();
  db = null;
}

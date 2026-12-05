import { app } from 'electron';
import fs from 'node:fs';
import path from 'node:path';

let file: string | null = null;

/** Appends a timestamped line to <userData>/logs/main.log (and the console). Never throws. */
export function log(message: string): void {
  const line = `${new Date().toISOString()} ${message}`;
  console.log(line);
  try {
    if (!file) {
      const dir = path.join(app.getPath('userData'), 'logs');
      fs.mkdirSync(dir, { recursive: true });
      file = path.join(dir, 'main.log');
    }
    fs.appendFileSync(file, `${line}\n`);
  } catch {
    // Logging must never break the app.
  }
}

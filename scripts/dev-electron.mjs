// Launches Electron for `npm run dev`. Clears ELECTRON_RUN_AS_NODE, which some terminals
// (e.g. ones hosted by an Electron app) set; with it Electron runs as plain Node and exits at once.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';

const electronPath = createRequire(import.meta.url)('electron');
const env = { ...process.env, VITE_DEV_SERVER_URL: 'http://localhost:5173' };
delete env.ELECTRON_RUN_AS_NODE;

const child = spawn(electronPath, ['.'], { stdio: 'inherit', env });
child.on('exit', (code) => process.exit(code ?? 0));

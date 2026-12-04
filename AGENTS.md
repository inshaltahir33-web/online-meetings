# Online Meetings for Desktop

This is a Windows Electron app (React + TypeScript), shipped as an MSIX on the Microsoft Store under the Bind Labs publisher.

## Read only what the task needs
Do NOT read the whole spec. Open only the file(s) the task names:
- `docs/spec/01-product.md`: what the app does, differences from the Mac app
- `docs/spec/02-stack-and-structure.md`: tech stack and folder layout
- `docs/spec/03-design-system.md`: colours, radius, layout
- `docs/spec/04-screens.md`: every screen
- `docs/spec/05-meeting-webview.md`: in-app meetings
- `docs/spec/06-calendar-sync.md`: Google / Microsoft / Zoom OAuth and sync
- `docs/spec/07-store-paywall-limits.md`: Store add-ons, paywall, free limits
- `docs/spec/08-data-model.md`: SQLite schema
- `docs/spec/09-branding-backend-packaging.md`: trademarks, Worker backend, MSIX
- `docs/spec/10-nfr-and-phases.md`: non-functional rules and build phases
- `docs/spec/11-screenshot-notes.md`: screenshot details that override the spec
- `docs/reference/*.png`: reference screenshots (open only the one named)
- `docs/LESSONS.md`: mistakes from earlier apps. Never repeat them.

## Rules
- Business logic lives in `core/` as pure TypeScript with no Electron or DOM imports. Every `core/` module has a Vitest test file next to it. Write the tests first.
- UI screens only compose components from `src/components/`. No one-off styling inside screens. All colours come from `src/theme/tokens.css`.
- Every screen handles 4 states: loading, empty, error, data.
- Renderer security: `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`. Privileged work goes through `preload.ts` IPC only.
- Never hardcode prices. Always read them from the Microsoft Store.
- Never use Google, Zoom or Microsoft logos. Use generic icons.
- Strict TypeScript. No `any`. No unused code.
- Keep changes to the scope of the task. Don't refactor unrelated files.

## Commands
- `npm run dev`: run the app
- `npm test`: run unit tests (must pass before you say a task is done)
- `npm run lint`: lint plus a type check
- `npm run dist:msix`: build the MSIX

## Finishing a task
Run the tests and lint. Then report in at most 5 lines: what changed, which tests were added, and anything left open. Do not paste full files or long logs.

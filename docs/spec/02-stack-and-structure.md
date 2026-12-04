## 2. Tech stack

The owner's other Store apps use the same stack, so keep it consistent.

| Layer | Choice | Why |
|---|---|---|
| Shell | **Electron (latest stable)** | Full Chromium, so Meet, Zoom web and Teams web all run with WebRTC (camera, mic, screen share) |
| UI | **React 18 + TypeScript + Vite** | |
| Styling | **Tailwind CSS** + CSS variables for theming (light/dark) | |
| State | Zustand | |
| Local DB | **better-sqlite3** (in the main process) | Tasks, reminders, cached events, settings |
| Secure token storage | **Electron `safeStorage`** (DPAPI) to encrypt OAuth tokens on disk | `keytar` is deprecated, so don't use it |
| Google OAuth | `google-auth-library` (installed-app flow, loopback redirect + PKCE) | |
| Microsoft OAuth | `@azure/msal-node` `PublicClientApplication` (interactive + loopback) | |
| Zoom OAuth | System browser, loopback redirect, plus a **tiny backend** for token exchange (Zoom requires a client secret) | |
| Store purchases | **Windows.Services.Store** through a small **C# .NET 8 helper** (`StoreBridge.exe`) bundled in the MSIX and talking JSON over stdin/stdout. (A C++/WinRT N-API addon is also fine if the developer prefers.) | |
| Packaging | `electron-builder` → **appx/msix** target | |
| Backend (small) | **Cloudflare Workers** (or any serverless) | Zoom token exchange/refresh, background-library manifest, remote config |
| Notifications | Electron `Notification` (toasts work in MSIX because the package provides the AUMID) | |
| Auto-start | MSIX `StartupTask` extension (user can toggle it in Settings) | Reminders fire even when the window is closed (tray) |

---

## 3. Folder structure

```
online-meetings/
├─ CLAUDE.md
├─ docs/SPEC.md, docs/reference/*.png
├─ electron/
│  ├─ main.ts                 # app lifecycle, windows, tray, IPC registration
│  ├─ preload.ts              # contextBridge API (no nodeIntegration in renderer)
│  ├─ meeting/
│  │  ├─ meetingSession.ts    # persistent partition, UA, permissions
│  │  └─ urlBuilder.ts        # ID/URL → webview URL (Section 6)
│  ├─ calendar/
│  │  ├─ google.ts  microsoft.ts  zoom.ts
│  │  ├─ syncEngine.ts        # merge, cache, refresh timer
│  │  └─ linkExtractor.ts     # find join links in events
│  ├─ auth/ oauthLoopback.ts tokenStore.ts
│  ├─ store/ storeBridge.ts   # spawns StoreBridge.exe, JSON RPC
│  ├─ db/ schema.sql db.ts
│  ├─ reminders/ scheduler.ts
│  └─ backgrounds/ library.ts # fetch manifest, download, cache
├─ store-bridge/              # C# .NET 8 console helper (Windows.Services.Store)
├─ src/                       # React renderer
│  ├─ app/ Router.tsx Layout.tsx Sidebar.tsx
│  ├─ screens/ JoinMeetings/ MeetingView/ Backgrounds/ Calendar/ Todo/ Reminders/ Paywall/ Onboarding/
│  ├─ components/ Sheet.tsx Pill.tsx SegmentedControl.tsx EmptyState.tsx ProCard.tsx ...
│  ├─ hooks/ useEntitlement.ts useCalendar.ts ...
│  └─ theme/ tokens.css
├─ backend/                   # Cloudflare Worker
└─ build/ appxmanifest additions, icons, store assets
```

**Security baseline:** `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true` for the renderer. All privileged work goes through `preload.ts` IPC.

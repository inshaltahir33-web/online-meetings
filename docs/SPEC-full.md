# Online Meetings for Desktop: Windows / Microsoft Store Build Spec

> **Publisher account:** Bind Labs (Microsoft Partner Center)
> **Reference app (copy features and UI):** [Online Meetings for Desktop, Mac App Store](https://apps.apple.com/pk/app/online-meetings-for-desktop/id6654920763?mt=12) by App Titans
> **Target:** Windows 10 (1809+) / Windows 11, packaged as **MSIX** and published on the **Microsoft Store**
> **Doc version:** 1.0 (1 Dec 2026)
> **Audience:** The developer, working with Claude Code / Claude Pro. Each section is written so you can hand it to Claude directly as a task.

---

## 0. How to use this document with Claude

1. Create the repo and put this file at `docs/SPEC.md`.
2. Create a `CLAUDE.md` in the repo root that contains the following:
   ```
   Read docs/SPEC.md before any task. Follow its tech stack, folder structure,
   design tokens and acceptance criteria exactly. Build phase by phase (Section 15).
   Never hardcode prices: always read them from the Microsoft Store.
   Never use Google/Zoom/Microsoft logos; use generic icons (Section 11).
   ```
3. Build one phase at a time (Section 15). At the end of each phase, ask Claude to check the work against that phase's **Acceptance criteria**.
4. Keep the screenshots of the reference app in `docs/reference/`. The ones the owner sent are: Paywall, Join Meetings, Join Meeting sheet, Backgrounds, Calendar, Reminders, Settings menu and New Task sheet.

---

## 1. Product summary

A desktop companion for online meetings. Users can:

- **Join** Google Meet, Zoom and Microsoft Teams meetings by ID or URL. The meeting opens **inside the app** in an embedded browser (webview), and the app **remembers the user's logins**.
- **Sync calendars** from **Google Calendar**, **Microsoft Outlook/Teams Calendar** and **Zoom** (scheduled Zoom meetings). They see upcoming meetings and join with one click.
- **Schedule** new meetings (Google Meet, Teams or Zoom) from inside the app.
- Browse a library of **virtual backgrounds** (images and videos) by category, and download or save them for use in their meeting app.
- Manage a **To-do** list and **Reminders** with Windows notifications.
- Unlock everything with **one Pro subscription**: Monthly, Yearly (7-day free trial) or Lifetime.

### Differences from the Mac reference app (owner decisions)

| Area | Mac reference | **Windows version (build this)** |
|---|---|---|
| Plans | Weekly, Monthly, Yearly, Lifetime × 3 tabs (Backgrounds / Bundle / Meetings) | **Only 3 plans: Monthly, Yearly, Lifetime.** No tabs, no Weekly. One "Pro" unlocks everything. |
| Free trial | 3-day trial on Monthly and Yearly | **7-day free trial on Yearly only** |
| CTA button | "START FREE TRIAL" | **"START FOR FREE"** when Yearly is selected and a trial is available. **"CONTINUE"** in every other case. |
| Calendar | macOS system calendar ("Allow Calendar Access") | **Direct OAuth sync: Google Calendar, Microsoft Calendar, Zoom** |
| Join meeting | Opens external app/browser | **Opens inside the app in a webview with persistent login sessions** |
| Window chrome | macOS traffic lights | **Windows-native title bar** (min/max/close on the right) |
| Legal text | iTunes / App Store wording | **Microsoft Store wording** (Section 8.6) |

---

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

---

## 4. Design system (copied from the screenshots)

### 4.1 Tokens

| Token | Light | Dark |
|---|---|---|
| `--bg` (content area) | `#F5F5F7` | `#121214` |
| `--sidebar-bg` | `#FFFFFF` | `#1A1A1D` |
| `--card` | `#FFFFFF` | `#202024` |
| `--text` | `#0B0B1A` | `#F2F2F5` |
| `--text-secondary` | `#6B6B78` | `#A0A0AB` |
| `--primary` (blue) | `#3478E5` | `#4A8BF0` |
| `--primary-disabled` | `#9DBDF3` | `#2C4770` |
| `--accent` (gold) | `#E9B949` | `#E9B949` |
| `--danger` (strike price) | `#E0483E` | `#FF6B61` |
| `--success` ("Today" dot) | `#34C759` | `#34C759` |
| `--border` | `#E8E8EC` | `#2C2C31` |
| `--overlay` (sheet backdrop) | `rgba(0,0,0,.35)` | `rgba(0,0,0,.55)` |

- **Font:** Inter (bundle it locally), with Segoe UI Variable as the fallback.
- **Radius:** cards 20px, inputs/buttons fully rounded (pill), segmented control 999px, sheet 24px on the left corners.
- **Shadows:** cards `0 1px 2px rgba(0,0,0,.04)`; selected plan card `0 8px 24px rgba(52,120,229,.35)`.
- **Rainbow gradient border** (Pro promo card and "Ready to Join" banner): 2px border, `linear-gradient(90deg, #3DA5F4, #F1A33C, #E9445A, #8DD07A, #3DA5F4)`.

### 4.2 Layout

- **Window:** default 1200×800, min 1000×680. Use the native Windows title bar or `titleBarOverlay` with the app name centered: "Online Meetings for Desktop".
- **Sidebar** (fixed 260px):
  - App icon (orange gradient camera tile) + **"Meetings"** in bold.
  - Section label "Meetings": **Join Meetings**, **Backgrounds**
  - Section label "Additional": **Calendar**, **To do**, **Reminders**, **Settings ›** (opens a popover menu)
  - Bottom: **Pro promo card** with a rainbow border, a collage image, "Meet Smarter, Look Better" and a gold **"Upgrade to Pro"** button. **Hide this card for Pro users** and show a small "Pro ✓" badge instead.
  - Selected item: blue pill with white icon and text.
- **Side sheets** (Join Meeting, New Task, New Reminder, Schedule Meeting): slide in from the right, 460px wide, full height, dim backdrop, ✕ at top-left, primary button pinned to the bottom (disabled = light blue).

---

## 5. Screens and features

### 5.1 First launch / onboarding (2 screens, then paywall)

1. **Welcome:** "Join any meeting in one click" with an illustration → Next
2. **Connect calendars (optional):** buttons for Google / Microsoft / Zoom, plus "Skip for now"
3. **Paywall** (Section 8), which can be closed with ✕ (show the ✕ after a 2-second delay)

Set the `onboardingDone` flag in the DB.

### 5.2 Join Meetings (home)

Matches screenshot 2.

- Title **"Join Meetings"**.
- 3 large service cards in a row: **Google Meet**, **Zoom Meetings**, **Microsoft Teams**, each with a soft colored icon tile (generic icons, see Section 11).
  - Clicking a card opens the **Join Meeting sheet** preset to that service.
- **Schedule** section header with:
  - **"+ Schedule Meeting"** (primary) → Schedule sheet (Section 7.5)
  - **Refresh** circle button → forces calendar sync
  - **Filter dropdown**: All / Google / Microsoft / Zoom
- **Body:**
  - **No calendar connected:** empty state with a calendar icon, **"Connect Your Calendar"**, the text "Connect Google, Microsoft or Zoom to see your upcoming meetings here.", 3 connect buttons, and a link "Why we need access".
  - **Connected:** list of upcoming events (next 14 days), grouped by **Today / Tomorrow / date**. Each row shows a color bar for the provider, title, time range, provider chip, organizer, and a **"Join"** button. The Join button appears only if a join link was found; it turns into a filled "Join now" from 10 minutes before the start until the end.

### 5.3 Join Meeting sheet

Matches screenshot 3.

- Title "Join Meeting". **Service selector** (small pill row: Google Meet / Zoom / Teams), preselected by whichever card was clicked.
- Segmented control: **Join with ID** | **Join with URL**
- **Join with ID**
  - "Meeting ID" input + **Paste** button
  - "Meeting Passcode" input + **Paste** button. Show this for Zoom and Teams; hide it for Google Meet, where the code is the ID.
- **Join with URL**
  - "Meeting URL" input + **Paste**. Auto-detect the service from the URL and switch the selector.
- **"Join meeting"** button, disabled until the input is valid.
- Validation:
  - Meet code `^[a-z]{3}-?[a-z]{4}-?[a-z]{3}$`
  - Zoom ID 9–11 digits (spaces allowed, strip them)
  - Teams ID: digits (spaces allowed)
  - URL must match the whitelist in Section 6.2
- **Free-user gate:** see Section 9.
- On success, the sheet closes and the **Meeting View** opens (Section 6), and the entry is saved to **Recent meetings**. Show the last 5 under the cards with a "Rejoin" option.

### 5.4 Backgrounds

Matches screenshot 4.

- Segmented control: **Image** | **Video**
- **"Ready to Join Your Meeting?"** banner (rainbow border) with the subtitle "Enter your meeting link and connect instantly with just one click." and a gold **Join Meeting** button that opens the Join sheet.
- **Category pill scroller** with ‹ › arrows: Abstract, Sports, Solid, Nature, Design, Tech, Office, Home, Fun, Holiday.
- 3-column grid of 16:9 rounded thumbnails; videos autoplay muted on hover.
- **Premium items** show a gold crown badge in the top-right corner. **Free:** 2 images + 2 videos are free (configurable via remote config); everything else is Pro.
- Clicking an item opens a **preview modal** with a large preview and these buttons:
  - **Download**: saves to `Pictures\Online Meetings Backgrounds\` and shows a toast "Saved. Upload it in Meet/Zoom/Teams → Backgrounds."
  - **Copy to clipboard** (images)
  - **Open folder**
  - **How to use**: a small help panel with 3 tabs (Meet / Zoom / Teams) explaining how to upload a custom background
  - Free user + crown item → open the paywall instead.
- **Content source:** a JSON manifest from the backend (`/backgrounds/manifest.json`) with `{id, type, category, thumbUrl, fullUrl, premium, width, height}`. Cache thumbnails locally. **Use our own licensed assets** (Pexels/Unsplash license or our own designs). **Do not copy the reference app's images**, and use no sports team logos.

### 5.5 Calendar

Matches screenshot 5, with real data added.

- Title "Calendar" and a card with ‹ **Month Year** ›, plus a **Today** button and a **Month / Week** toggle. Week view is a nice-to-have for v1.1.
- Month grid, **Monday first**, rounded day cells, date number bottom-right, "● Today" in green on today.
- Events appear as up to 3 small colored chips per cell (provider color + truncated title), then "+N more".
- Clicking a day opens a **day agenda sheet** listing that day's events with Join / Open in provider buttons, plus a **"+ Schedule"** button for that day.
- A header **filter** (All / Google / Microsoft / Zoom) and a **"Connected accounts"** button open the accounts panel (Section 7.6).
- Provider colors: Google `#1A73E8`, Microsoft `#5B5FC7`, Zoom `#2D8CFF`, Local tasks/reminders `#E9B949`.
- Also show local **Tasks** (with due dates) and **Reminders** on the grid as small gold dots (toggle in the filter).

### 5.6 To do

Matches screenshot 8.

- Segmented control: **All Task** | **Completed**
- Empty state: "No Tasks", "You have no tasks yet. Create one to get started.", **New Task**
- List: checkbox, title, date/time, note preview, and a ⋯ menu (Edit / Delete). Checking a task moves it to Completed with a strike-through animation.
- **New Task sheet:**
  - Title (+ Paste)
  - Add Date (dd/mm/yyyy picker)
  - Add Time (default = next full hour)
  - Notes (multiline)
  - **Add Task** button
- If the task has a date and time, schedule a toast notification at that time.
- **Free limit:** 5 active tasks (Section 9).

### 5.7 Reminders

Matches screenshots 6–7.

- Empty state: "No Reminders", "You have no reminders yet. Create one to get started.", **New Reminder**
- **New Reminder sheet:** Title, Date, Time, Repeat (Never / Daily / Weekdays / Weekly / Monthly), Alert (At time / 5 / 10 / 15 / 30 min before), Notes.
- List grouped as Upcoming / Past, with a toggle to enable or disable each reminder.
- Fires a **Windows toast** with "Snooze 10 min" and "Done" actions.
- **Meeting reminders:** for synced calendar events, toast N minutes before (default 5, set in Settings) with a **"Join"** action that opens the Meeting View directly.
- **Free limit:** 3 active reminders.

### 5.8 Settings (popover menu off the sidebar)

Matches screenshot 7, with Windows additions.

| Item | Action |
|---|---|
| Dark Mode (toggle) | Light / Dark. Also offer "System" in the full Settings page. |
| Restore | Re-check Store licenses (Section 8.5) and show a result toast |
| Rate Us | `ms-windows-store://review/?ProductId=<STORE_ID>` |
| Support | `mailto:<support email>?subject=Online Meetings Support (v{version})` |
| More Apps | `ms-windows-store://publisher/?name=Bind Labs` |
| Share App | Copy the Store link to the clipboard + toast (or the Windows share sheet) |
| **Preferences…** (new) | Full settings page, below |

**Full Settings page:**
- Appearance
- Launch at startup
- Minimize to tray on close
- Meeting reminder lead time
- Notifications on/off
- Connected calendar accounts
- **Meeting logins**: "Clear Google login / Clear Zoom login / Clear Teams login / Clear all"
- Manage subscription (`https://account.microsoft.com/services`)
- Privacy Policy, Terms of Use, About/version

---

## 6. In-app meeting webview (core feature)

### 6.1 Behavior

- Clicking Join opens the **Meeting View** inside the app. By default it replaces the content area. The sidebar collapses to icons, and a **"Pop out"** button moves it to its own window.
- **Top bar:** service icon + host name, ← Back, ⟳ Reload, **Open in browser**, **Pop out**, and a red **Leave** button. Leave asks for confirmation and destroys the webview, which releases the camera and mic.
- **Only one active meeting at a time.** If the user joins another, ask "Leave current meeting?".
- Navigating away from the Meeting View while in a call keeps the call alive. Show a small floating "In meeting · Return" pill.

### 6.2 URL building and whitelist (`urlBuilder.ts`)

| Input | Webview URL |
|---|---|
| Meet code `abc-defg-hij` | `https://meet.google.com/abc-defg-hij` |
| Meet URL | as-is (must be `meet.google.com`) |
| Zoom ID + passcode | `https://app.zoom.us/wc/{id}/join?pwd={passcode}` |
| Zoom URL `https://*.zoom.us/j/{id}?pwd=X` | rewrite to `https://app.zoom.us/wc/{id}/join?pwd=X` (the web client avoids the "download Zoom" page) |
| Teams ID + passcode | `https://teams.microsoft.com/meet/{id}?p={passcode}` (**verify during dev**) |
| Teams URL | as-is (`teams.microsoft.com`, `teams.live.com`) |

**Allowed navigation hosts:**
- `meet.google.com`, `accounts.google.com`, `*.google.com`, `*.gstatic.com`
- `*.zoom.us`, `zoom.us`
- `teams.microsoft.com`, `teams.live.com`, `login.microsoftonline.com`, `login.live.com`, `*.microsoft.com`, `*.skype.com`, `*.office.com`

Any other navigation, and any `window.open`, gets opened in the system browser with `shell.openExternal` and is blocked in the webview.

### 6.3 Persistent logins (owner requirement)

- Use **one persistent session partition** for all meetings: `session.fromPartition('persist:meetings')`. Cookies, localStorage and IndexedDB survive app restarts, so the user stays signed in to Google, Zoom and Teams.
- Use a `WebContentsView` (or `<webview partition="persist:meetings">`) for the webview.
- "Clear login" in Settings calls `ses.clearStorageData({ origin })` for the relevant origins. "Clear all" calls `ses.clearStorageData()`.
- **User agent:** set a clean, current **Chrome** UA on the partition (strip `Electron/x.y` and the app name). Teams and Meet block unknown browsers.

### 6.4 Camera, microphone and screen share

- `ses.setPermissionRequestHandler`: allow `media`, `notifications`, `fullscreen` and `clipboard-sanitized-write` **only** for whitelisted hosts. Deny everything else.
- `ses.setPermissionCheckHandler` should use the same rules.
- Screen share: `ses.setDisplayMediaRequestHandler` shows our own picker (screens and windows from `desktopCapturer`, with thumbnails).
- The MSIX manifest needs the capabilities `webcam` and `microphone` (Section 13).

### 6.5 Known risk: Google sign-in in embedded browsers

Google sometimes blocks sign-in inside embedded browsers ("This browser or app may not be secure").

- The clean Chrome UA usually prevents this.
- If Google's block page is detected (URL contains `/signin/rejected` or similar), show a banner: "Google blocked sign-in here. **Join as guest** or **Open in browser**." Most Meet meetings allow guest "Ask to join".
- **Calendar OAuth never uses the webview.** It always uses the system browser (Section 7.1). This is required by Google and Microsoft.

### 6.6 Acceptance criteria

- [ ] Join by ID and by URL works for all 3 services. Camera, mic and screen share work.
- [ ] Sign in to Google/Zoom/Teams once, quit the app, reopen and join again: still signed in.
- [ ] "Clear Zoom login" signs out of Zoom only.
- [ ] Non-whitelisted links open in the default browser.
- [ ] Leave releases the camera (the webcam light turns off).

---

## 7. Calendar sync

### 7.1 OAuth pattern (all 3 providers)

1. The user clicks Connect.
2. The app starts a **loopback HTTP server** on `127.0.0.1:<random port>`.
3. It opens the **system browser** to the provider's consent page (PKCE where supported).
4. The redirect comes back to the loopback, and the app exchanges the code for tokens.
5. Tokens are encrypted with `safeStorage` and saved in the DB (`accounts` table).
6. Refresh tokens are used silently. On `invalid_grant`, mark the account "Reconnect needed" and show a banner.
7. **Multiple accounts per provider are allowed** (e.g. 2 Google accounts).

### 7.2 Google Calendar

- **Google Cloud project:** OAuth client of type **Desktop app**. For installed apps, Google says the "client secret" is not treated as confidential, so it can ship in the app.
- **Scopes:** `openid email profile`, `https://www.googleapis.com/auth/calendar.readonly`, `https://www.googleapis.com/auth/calendar.events`
- These are **sensitive scopes**, so the app must pass **Google OAuth verification** before public release: privacy policy URL, homepage on the bindlabs site, a YouTube demo video of the consent flow, and a scope justification. **Start this early; it takes days to weeks.** Up to 100 test users work without verification.
- **Read:** `GET /calendar/v3/users/me/calendarList`, then for each selected calendar `GET /calendars/{id}/events?timeMin&timeMax&singleEvents=true&orderBy=startTime`
- **Join link:** `event.hangoutLink`, else `conferenceData.entryPoints[type=video].uri`, else run `linkExtractor` on location/description.
- **Create:** `POST /calendars/primary/events?conferenceDataVersion=1` with `conferenceData.createRequest = { requestId: uuid, conferenceSolutionKey: { type: "hangoutsMeet" } }`. This auto-creates a Meet link.

### 7.3 Microsoft Calendar (Outlook / Teams)

- **Entra ID app registration:** account type **"Any organizational directory + personal Microsoft accounts"**, platform **Mobile & desktop**, redirect `http://localhost`. It is a public client, so no secret is needed. Add **Publisher verification** (MPN ID) so the consent screen shows "verified".
- **Scopes:** `openid profile offline_access User.Read Calendars.ReadWrite`
- **Read:** `GET https://graph.microsoft.com/v1.0/me/calendarView?startDateTime=..&endDateTime=..&$top=200`, with header `Prefer: outlook.timezone="<IANA→Windows tz>"`
- **Join link:** `event.onlineMeeting.joinUrl`, else `linkExtractor` on `location.displayName` / `body.content`.
- **Create:** `POST /me/events` with `isOnlineMeeting: true, onlineMeetingProvider: "teamsForBusiness"`. This only works for **work/school accounts**. For personal accounts, create the event without the Teams link and hide the "Add Teams link" toggle.
- Note: some company tenants require admin consent. Show a friendly error with a link explaining this.

### 7.4 Zoom ("Zoom calendar")

Zoom's API is about **scheduled meetings**, so this is the "Zoom calendar".

- **Zoom App Marketplace:** create a **General App (user-managed OAuth)**. Redirect: our backend URL (see below). **Granular scopes:** `user:read:user`, `meeting:read:list_meetings`, `meeting:read:meeting`, `meeting:write:meeting`.
- Until the app is **published on the Zoom Marketplace** (Zoom review, which needs a privacy policy, support URL and test account), only users added in the dev console can connect. **Submit for Zoom review early.**
- Zoom's token exchange needs the **client secret**, so do it on the **backend**:
  - The app opens the browser to `https://zoom.us/oauth/authorize?...&redirect_uri=https://api.bindlabs.<domain>/zoom/callback&state=<loopbackPort+nonce>`
  - The backend exchanges the code for tokens and redirects to `http://127.0.0.1:<port>/zoom?code=<one-time-handle>`, and the app fetches the tokens from the backend once.
  - Refresh: the app calls `POST backend/zoom/refresh` with the refresh token.
- **Read:** `GET https://api.zoom.us/v2/users/me/meetings?type=upcoming&page_size=100` (use `join_url`, `start_time`, `duration`, `timezone`)
- **Create:** `POST /v2/users/me/meetings` with `{topic, type:2, start_time, duration, timezone, password?, settings:{join_before_host:true}}`

### 7.5 Schedule Meeting sheet

- **Provider:** Google Meet / Microsoft Teams / Zoom, plus a "Calendar account" dropdown when more than one account is connected.
- Fields: Title, Date, Start time, Duration (15/30/45/60/90/custom), Guests (emails, chips), Description, and an "Add video link" toggle (on by default).
- On create:
  - Call the provider API.
  - Show a success sheet with the join link, a **Copy link** button and **Add reminder** (pre-filled).
  - Refresh the sync.
- If no account is connected for the chosen provider, show "Connect Google to schedule" with an inline connect button.

### 7.6 Connected accounts panel

- List of accounts: provider icon, email, last synced time, and a status of OK or Reconnect.
- Per account: a calendar checklist (Google/Microsoft can have several calendars) and **Disconnect**. Disconnect revokes the token where possible and deletes cached events.

### 7.7 Sync engine

- Sync on launch, every **10 minutes** while the app is running, on manual refresh, and after creating an event.
- Window: **today − 7 days → today + 60 days**.
- Normalize everything into the `events` table (Section 10). Upsert by `(provider, accountId, providerEventId)` and delete events missing from the latest fetch inside the window.
- **Offline:** show cached data with an "Offline · last synced X" note.
- `linkExtractor` regexes:
  - `https://meet\.google\.com/[a-z\-]+`
  - `https://[\w.-]*zoom\.us/(j|my|w)/[^\s"<]+`
  - `https://teams\.(microsoft|live)\.com/[^\s"<]+`

### 7.8 Acceptance criteria

- [ ] Connect, see and refresh events for Google (personal and Workspace), Microsoft (personal and work) and Zoom.
- [ ] Two Google accounts at once work.
- [ ] Events show in the correct local timezone (test with Asia/Karachi and America/New_York).
- [ ] The Join button opens the in-app webview for the right service.
- [ ] Scheduling creates a real meeting with a working link on each provider.
- [ ] Tokens are not readable in plain text on disk.

---

## 8. Subscriptions and paywall (Microsoft Store)

### 8.1 Products (create in Partner Center → the app → Add-ons)

| Plan | Add-on type | Product ID (in-app offer token) | Period | Trial | Notes |
|---|---|---|---|---|---|
| **Monthly** | Subscription | `pro_monthly` | 1 month | **None** | |
| **Yearly** | Subscription | `pro_yearly` | 1 year | **1 week (7 days) free** | Highlighted / default selection |
| **Lifetime** | Durable | `pro_lifetime` | Product lifetime: **Forever** | n/a | One-time payment |

- Each is set with **manual per-market prices**. The owner sets these; don't rely only on auto-conversion.
- All three unlock the same entitlement: **`isPro = true`**.
- No other plans or tabs. **Do not build Weekly.**

### 8.2 StoreBridge (C# helper) commands

```
getProducts      -> [{ id, storeId, title, formattedPrice, formattedBasePrice, isOnSale,
                       currencyCode, isSubscription, period, hasTrial, trialDays }]
getEntitlement   -> { isPro, activePlan, expiresAt, isTrialActive }
purchase {id, useTrialSku} -> { status: Succeeded|AlreadyPurchased|NotPurchased|NetworkError|ServerError, entitlement }
restore          -> same as getEntitlement (forces license refresh)
```

Implementation notes:
- `StoreContext.GetDefault()`. In a desktop (Win32) app you **must** call `WinRT.Interop.InitializeWithWindow.Initialize(storeContext, hwnd)` before `RequestPurchaseAsync`, or the purchase dialog fails. Pass the Electron main window HWND (`win.getNativeWindowHandle()`) to the helper.
- Products: `GetAssociatedStoreProductsAsync(new[] { "Durable" })`. Subscriptions are durables whose `StoreSku.IsSubscription == true`.
- Trial: on `pro_yearly`, find the SKU where `sku.IsSubscription && sku.SubscriptionInfo.HasTrialPeriod`. `trialDays` comes from `TrialPeriod` / `TrialPeriodUnit`.
- Entitlement: `GetAppLicenseAsync()` → `AddOnLicenses`. Match by `InAppOfferToken` and check `IsActive` and `ExpirationDate`.
- Listen to `OfflineLicensesChanged` and push entitlement updates to the renderer.
- Cache the last entitlement in the DB (with a timestamp) so Pro works offline. Re-verify on launch and every 6 hours.
- Optional, matching the owner's other apps: server-side verification via the Microsoft Store collections/purchase API with an Entra ID service principal. This is not required for v1 because there is no paid API cost.

### 8.3 Paywall UI

Based on screenshot 1, simplified.

- Full-window modal with a soft blurred collage background at the top and ✕ at top-right.
- **Title:** "Meet Smarter, Look Better"
- **Subtitle:** "Join meetings instantly, sync all your calendars and unlock every premium background."
- **3 benefit chips** in a row with blue checks:
  - "Unlimited meeting joins & calendar sync"
  - "Unlimited tasks & reminders"
  - "All premium backgrounds unlocked"
- **3 plan cards** in a row (no tabs). **Yearly is selected by default and in the middle.**

| Card | Top badge | Name | Price line (from Store) | Sub-line |
|---|---|---|---|---|
| Monthly | "Basic" (grey) | Monthly | `{formattedPrice}` | "Billed monthly" |
| **Yearly** (selected style: blue fill, white text, glow) | **"7-Day Free Trial"** (gold) when trial is available, else "Best Value" | Yearly | `{formattedPrice}` | "≈ {price/12}/month" + "Save X%" vs monthly |
| Lifetime | "Pay Once" (grey). Show **"X% Off"** only if the Store reports `isOnSale` | Lifetime | `{formattedPrice}` | "One-time payment". If on sale, show "Before ~~{formattedBasePrice}~~" in red |

- **Prices always come from `getProducts()`. Never hardcode** (the Store localizes currency per market).
- "≈/month" and "Save X%": parse numbers from the formatted prices (respect the locale's decimal separator). **If parsing fails, hide those lines.** Never show wrong numbers.
- **Do not show a fake "Before" price.** Only show it during a real Store sale, because fake reference prices break Store policy.
- **Dynamic helper line above the CTA:**
  - Yearly + trial available: "7-day free trial, then {yearlyPrice}/year. Cancel anytime."
  - Yearly, no trial: "{yearlyPrice}/year, auto-renews. Cancel anytime."
  - Monthly: "{monthlyPrice}/month, auto-renews. Cancel anytime."
  - Lifetime: "One-time payment of {lifetimePrice}. Yours forever."

### 8.4 CTA button logic (owner requirement)

```ts
const trialAvailable =
  selectedPlan === 'pro_yearly' &&
  yearlyProduct?.hasTrial === true &&
  !userHasEverSubscribed;            // see note below

ctaLabel = trialAvailable ? 'START FOR FREE' : 'CONTINUE';
```

- `userHasEverSubscribed`: true if any Pro add-on license was ever seen on this Microsoft account (store a flag in the DB when a license is observed) or if the user is currently Pro. The Store itself decides final trial eligibility in the purchase dialog. This flag just avoids promising a trial to returning users.
- The button is full width, blue, with a » chevron. Show a spinner during purchase and disable the button.
- **Results:**
  - Succeeded / AlreadyPurchased: close the paywall, show a confetti toast "Welcome to Pro!", unlock instantly.
  - NotPurchased (user cancelled): stay on the paywall quietly.
  - Network/Server error: toast "Couldn't reach Microsoft Store. Try again."
- If the user is already Pro, the paywall shows a "You're Pro ✓" state with the plan and renewal date and a "Manage subscription" link. Lifetime users see "Lifetime ✓".

### 8.5 Restore

`restore` → refresh licenses. Show "Purchases restored, you're Pro" or "No active purchases found for this Microsoft account."

### 8.6 Legal footer (Microsoft wording, replaces Apple's text)

> Subscriptions renew automatically unless cancelled at least 24 hours before the end of the current period. Payment is charged to your Microsoft account at confirmation of purchase. If you start the free trial, you will be charged when the trial ends unless you cancel before then. You can manage or cancel your subscription anytime at account.microsoft.com/services. The Lifetime plan is a one-time purchase.

Then the links: **RESTORE PURCHASE • PRIVACY POLICY • TERMS OF USE**

### 8.7 When the paywall appears

- After onboarding.
- On "Upgrade to Pro" (sidebar card).
- When a free limit is hit (Section 9).
- When a crown background is clicked.
- Once per day max on app launch for free users (after the 3rd launch). Make this configurable.

### 8.8 Acceptance criteria

- [ ] All 3 plans load with real localized Store prices. In a market without a trial, the yearly card shows "Best Value" and the CTA says CONTINUE.
- [ ] Yearly + eligible → "START FOR FREE". Monthly/Lifetime → "CONTINUE". A returning subscriber selecting Yearly → "CONTINUE".
- [ ] A purchase in the Store sandbox/test (flight the app to a test group) unlocks Pro instantly. Pro survives restart and works offline.
- [ ] Restore works on a second PC with the same Microsoft account.
- [ ] A cancelled or expired subscription removes Pro after expiry.

---

## 9. Free vs Pro

Values come from remote config (`/config.json`) with these defaults:

| Feature | Free | Pro |
|---|---|---|
| Meeting joins (in-app webview) | **3 per day** | Unlimited |
| Calendar accounts connected | **1 account** (any provider) | Unlimited |
| View synced events + Join from calendar | ✓ (counts toward joins) | ✓ |
| Schedule meetings | ✗ (paywall) | ✓ |
| Active tasks | **5** | Unlimited |
| Active reminders | **3** | Unlimited |
| Meeting reminder toasts | ✓ | ✓ |
| Backgrounds | **2 images + 2 videos** | All |
| Dark mode | ✓ | ✓ |

When a limit is hit, show a small dialog ("You've used 3 of 3 free joins today. Go Pro for unlimited.") with **See plans** (opens the paywall) and **Not now**.

---

## 10. Local data model (SQLite)

```sql
CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT);

CREATE TABLE accounts (
  id TEXT PRIMARY KEY, provider TEXT CHECK(provider IN ('google','microsoft','zoom')),
  email TEXT, display_name TEXT, token_blob BLOB,          -- safeStorage encrypted JSON
  status TEXT DEFAULT 'ok', last_synced_at INTEGER, created_at INTEGER);

CREATE TABLE calendars (
  id TEXT PRIMARY KEY, account_id TEXT, provider_calendar_id TEXT,
  name TEXT, color TEXT, enabled INTEGER DEFAULT 1);

CREATE TABLE events (
  id TEXT PRIMARY KEY, provider TEXT, account_id TEXT, calendar_id TEXT,
  provider_event_id TEXT, title TEXT, start_at INTEGER, end_at INTEGER, all_day INTEGER,
  location TEXT, organizer TEXT, join_url TEXT, join_service TEXT,  -- meet|zoom|teams|null
  raw_json TEXT, updated_at INTEGER,
  UNIQUE(provider, account_id, provider_event_id));

CREATE TABLE tasks (
  id TEXT PRIMARY KEY, title TEXT NOT NULL, due_at INTEGER, notes TEXT,
  completed INTEGER DEFAULT 0, completed_at INTEGER, created_at INTEGER);

CREATE TABLE reminders (
  id TEXT PRIMARY KEY, title TEXT NOT NULL, fire_at INTEGER, repeat TEXT DEFAULT 'never',
  alert_offset_min INTEGER DEFAULT 0, notes TEXT, enabled INTEGER DEFAULT 1, created_at INTEGER);

CREATE TABLE recent_meetings (
  id TEXT PRIMARY KEY, service TEXT, display TEXT, url TEXT, joined_at INTEGER);

CREATE TABLE usage (day TEXT, key TEXT, count INTEGER, PRIMARY KEY(day, key)); -- free limits

CREATE TABLE entitlement_cache (id INTEGER PRIMARY KEY CHECK(id=1),
  is_pro INTEGER, plan TEXT, expires_at INTEGER, ever_subscribed INTEGER, checked_at INTEGER);
```

All times are stored as UTC epoch ms and rendered in the local timezone.

---

## 11. Branding, trademarks and Store policy

- **Do not use the official Google Meet, Zoom or Microsoft Teams logos.** Use generic icons (camera, video, people) in soft colored tiles, as in the reference screenshots. Service names in text are fine (nominative use).
- Add this to the About page and the Store description: *"This app is an independent product and is not affiliated with, endorsed or sponsored by Google, Zoom Video Communications or Microsoft."*
- The app name must not contain "Zoom", "Teams" or "Meet" as a brand. Suggested names (check availability in Partner Center):
  - "Online Meetings for Desktop"
  - "Meetings Hub: Join & Schedule"
  - "One Click Meetings: Calendar Join"
- Use our own app icon (orange gradient camera tile, similar style, our own drawing).
- All background images/videos must be licensed by us.

---

## 12. Backend (Cloudflare Worker)

| Endpoint | Purpose |
|---|---|
| `GET /config.json` | Free limits, paywall frequency, feature flags, minimum app version |
| `GET /backgrounds/manifest.json` | Background library (assets on R2/CDN) |
| `GET /zoom/callback` | Zoom OAuth code → tokens (uses `ZOOM_CLIENT_SECRET` env). Stores tokens under a one-time handle for 60s, then redirects to the app loopback |
| `POST /zoom/token` | App exchanges the one-time handle for tokens |
| `POST /zoom/refresh` | Refresh Zoom token |
| `POST /zoom/deauth` | Zoom deauthorization webhook (required by Zoom Marketplace) |

No user data is stored server-side beyond the 60-second handle.

---

## 13. MSIX packaging and Store submission checklist

**Manifest capabilities:**
```xml
<Capabilities>
  <rescap:Capability Name="runFullTrust" />
  <Capability Name="internetClient" />
  <DeviceCapability Name="webcam" />
  <DeviceCapability Name="microphone" />
</Capabilities>
```
- **StartupTask** extension (`TaskId="OnlineMeetingsStartup"`, disabled by default; the user enables it in Settings).
- Identity Name, Publisher and PublisherDisplayName must exactly match Partner Center → **Bind Labs** → Product identity.
- Include `StoreBridge.exe` (self-contained .NET 8, win-x64 + win-arm64) inside the package.
- Build **x64 and arm64**.

**Partner Center:**
- [ ] Reserve the app name under the Bind Labs account
- [ ] Create the 3 add-ons (Section 8.1) with per-market prices; 1-week trial on yearly
- [ ] **Privacy policy URL** (required because of camera/mic, calendar data and OAuth). Host it on the bindlabs site.
- [ ] Age rating questionnaire (IARC)
- [ ] Notes for certification: explain webcam/mic use (in-app meetings), give a test meeting link, and explain that calendar sign-in is optional. Explain `runFullTrust` (Electron desktop app).
- [ ] Store listing: description, features, 4+ screenshots at 1920×1080 (Windows-styled), logo assets
- [ ] Submit to a **private flight** first to test real purchases

**External approvals (start in Phase 1, they take time):**
- [ ] Google OAuth consent screen verification (sensitive scopes)
- [ ] Zoom Marketplace app review
- [ ] Microsoft Entra publisher verification

---

## 14. Non-functional requirements

- Cold start under 2 seconds to an interactive sidebar.
- Memory: no leaked webviews. Destroy them on Leave.
- Accessibility: full keyboard navigation, visible focus rings, `aria-label` on icon buttons, respect Windows text scaling.
- Crash/error logging: local rotating log file plus optional Sentry (no personal data, no tokens, no meeting URLs with passwords).
- **Single instance lock.** A second launch focuses the existing window.
- **Tray icon** with Open, Join meeting…, Next meeting: "{title} at {time}" and Quit.
- **Deep links** (nice-to-have): register `onlinemeetings://join?url=...`.

---

## 15. Build phases (give these to Claude one at a time)

| Phase | Scope | Done when |
|---|---|---|
| **1. Skeleton** | Electron + React + Vite + Tailwind, security baseline, sidebar layout, routing, theme tokens, dark mode, SQLite, single instance, tray. **Also kick off the Google/Zoom/Entra registrations.** | All sidebar screens render with empty states matching the screenshots, in light and dark |
| **2. Tasks & Reminders** | To-do + Reminders CRUD, sheets, toast notifications, repeat logic, startup task | Notifications fire on time, including with the window closed to tray |
| **3. Meeting webview** | Join sheet, URL builder, Meeting View, persistent partition, permissions, screen-share picker, recent meetings, clear logins | Section 6.6 passes |
| **4. Calendar sync** | OAuth loopback, Google, Microsoft, Zoom (+ backend), sync engine, Calendar month view, home schedule list, day agenda, accounts panel, meeting-reminder toasts | Section 7.8 passes |
| **5. Schedule meeting** | Schedule sheet for all 3 providers | Real meetings are created with links |
| **6. Backgrounds** | Manifest, grid, categories, preview, download/save, help panel | Works offline with cached thumbnails |
| **7. Store & paywall** | StoreBridge helper, paywall UI, CTA logic, entitlement gating, free limits, restore, remote config | Section 8.8 passes |
| **8. Polish & ship** | Onboarding, settings page, accessibility, MSIX build x64/arm64, Store assets, flight testing | Passes Store certification |

**Starter prompt for Claude (Phase 1):**
> Read docs/SPEC.md fully. Implement Phase 1 only. Use the exact folder structure (Section 3), design tokens (Section 4) and screen empty states (Section 5). Show me the file tree and run the app when done, then list the Phase 1 acceptance points and confirm each one.

---

## 16. Open items for the owner

1. Final **Store app name** (Section 11 suggestions).
2. **Prices per market** for Monthly / Yearly / Lifetime.
3. **Support email**, **privacy policy** and **terms** URLs on the bindlabs site.
4. Confirm the **free limits** in Section 9. They are configurable remotely, so they can change after launch.
5. Background library: who supplies the licensed images and videos, and how many per category for launch (suggested: 12 images + 4 videos per category).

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

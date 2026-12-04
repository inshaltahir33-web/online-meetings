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

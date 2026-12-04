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

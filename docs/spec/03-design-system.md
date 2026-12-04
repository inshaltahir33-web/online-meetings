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

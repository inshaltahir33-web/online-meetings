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

# Screenshot notes (reference app vs spec)

Screenshots are in `docs/reference/`. Where a screenshot shows more detail than the spec, the item is listed here. Decisions are marked **[DECIDED]**. They override the spec.

## Join Meetings home (17)
- Upcoming meetings are shown as **cards in a 3-column grid**, not list rows. Each card has a service icon tile, a copy-link button (top-right), a red "In 19min" chip, the time range, the title, the service name in grey, and a full-width **Join** button.
- Cards are grouped under "Today" / "Tomorrow" labels.
- **[DECIDED] Use cards (screenshot), not list rows (spec 5.2).**

## Calendar (18–21)
- Days with events show **small coloured dots** above the date (one per event, up to 3), not title chips.
- Clicking an event dot opens a **popover card** (same design as the home meeting card: "In 7 days" chip, time, title, service, Join, copy button), not a side sheet.
- **[DECIDED] Use the popover card (screenshot) instead of the day agenda sheet (spec 5.5).** If a day has more than one event, the popover lists them stacked, each with Join + copy.

## To do (13, 14)
- Task card: icon tile, ⋮ menu, date chip + time chip, title, grey note, full-width **"Mark as completed"** button.
- Completed tab: title and note are struck through, red-tinted **"Remove from completed"** button.
- After completing, a dark toast "Task completed · **Undo**" appears at the bottom.
- "New Task" button sits top-right once the list has items.
- The Title field's Paste button becomes **Clear** once it has text (12).

## Reminders (15, 16)
- New Reminder sheet fields: Reminder Title, Date + Time (side by side), **Alert Time** (e.g. "5 min before") + **Snooze For** (e.g. "5 min") side by side, Notes.
- The hint under Notes reads "Add a meeting link to the notes to join from the alert."
- **[DECIDED] Keep Repeat from spec 5.7 AND add Snooze For.** Field order: Title; Date + Time; Repeat; Alert Time + Snooze For; Notes. The toast's Snooze action uses the Snooze For value.
- Reminder card: bell tile, ⋮ menu, date + time chips, title, grey note, full-width **Edit** button.

## Settings (10)
- Popover with: Dark Mode toggle, Restore, Rate Us, Support, More Apps, Share App. Spec adds "Preferences…".

## Backgrounds (04, 05)
- While loading, grey placeholder tiles with an image icon are shown. Use skeletons in the same layout.

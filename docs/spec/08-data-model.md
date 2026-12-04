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

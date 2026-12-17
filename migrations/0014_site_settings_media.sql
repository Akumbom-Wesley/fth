-- Migration 0014: site settings and an image library (Sprint 6).
--
-- Settings (logo, menus, home layout, contact and social links, the
-- announcement bar) are one JSON document with a draft and a published
-- version, like the website texts. NULL published = the built-in defaults.
CREATE TABLE site_settings (
  key            TEXT PRIMARY KEY NOT NULL,      -- always 'site'
  has_draft      INTEGER NOT NULL DEFAULT 0 CHECK (has_draft IN (0, 1)),
  draft_json     TEXT,
  draft_by       TEXT REFERENCES team_members(id),
  draft_at       TEXT,
  published_json TEXT,
  published_by   TEXT REFERENCES team_members(id),
  published_at   TEXT
);

CREATE TABLE site_settings_history (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  json          TEXT NOT NULL,
  published_by  TEXT REFERENCES team_members(id),
  published_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- Site images kept in the database (up to 1.5 MB each), so uploads work
-- without extra storage. Served from /media/db/<id>.<ext>.
CREATE TABLE media_files (
  id            TEXT PRIMARY KEY NOT NULL,
  label         TEXT NOT NULL DEFAULT '',
  content_type  TEXT NOT NULL CHECK (content_type IN ('image/jpeg', 'image/png', 'image/webp')),
  size          INTEGER NOT NULL,
  bytes         BLOB NOT NULL,
  created_by    TEXT REFERENCES team_members(id),
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

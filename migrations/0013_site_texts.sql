-- Migration 0013: editable website texts (Sprint 6, "no static content").
--
-- One row per text the team has edited. NULL means "the wording that ships
-- with the site" (app/i18n/messages). A draft is only visible to team
-- members in preview until it is published.
CREATE TABLE site_texts (
  key                TEXT PRIMARY KEY NOT NULL,   -- e.g. "home.intro"
  has_draft          INTEGER NOT NULL DEFAULT 0 CHECK (has_draft IN (0, 1)),
  draft_en           TEXT,
  draft_fr           TEXT,
  draft_by           TEXT REFERENCES team_members(id),
  draft_at           TEXT,
  published_en       TEXT,
  published_fr       TEXT,
  published_by       TEXT REFERENCES team_members(id),
  published_at       TEXT
);

-- Every publish, so any earlier wording can be brought back.
CREATE TABLE site_text_history (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  key           TEXT NOT NULL,
  en            TEXT,          -- NULL: the shipped wording
  fr            TEXT,
  published_by  TEXT REFERENCES team_members(id),
  published_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX site_text_history_key_idx ON site_text_history(key, id);

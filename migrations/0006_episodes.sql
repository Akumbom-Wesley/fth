-- Migration 0006: guests, episodes and YouTube videos (Sprint 4).

-- A podcast guest. Sprint 5 adds the pipeline (requests, status).
CREATE TABLE guests (
  id            TEXT PRIMARY KEY NOT NULL,
  person_id     TEXT REFERENCES people(id),
  name          TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT '',        -- e.g. "Founder, Achidi Tech"
  bio_en        TEXT NOT NULL DEFAULT '',
  bio_fr        TEXT NOT NULL DEFAULT '',
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- One published conversation. Episode text is English (the podcast is
-- English only); a French summary is optional.
CREATE TABLE episodes (
  id                TEXT PRIMARY KEY NOT NULL,
  number            INTEGER NOT NULL UNIQUE,
  slug              TEXT NOT NULL UNIQUE,              -- "3-the-making-of-a-founder"
  title             TEXT NOT NULL,
  guest_id          TEXT REFERENCES guests(id),
  summary_en        TEXT NOT NULL DEFAULT '',
  summary_fr        TEXT NOT NULL DEFAULT '',
  youtube_video_id  TEXT UNIQUE,
  released_on       TEXT,                              -- YYYY-MM-DD
  status            TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  created_by        TEXT REFERENCES team_members(id),
  created_at        TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at        TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX episodes_status_idx ON episodes(status, released_on);

-- Videos seen in the channel's public feed. The team turns a video into an
-- episode, or marks it "not an episode" (Shorts, trailers).
CREATE TABLE youtube_videos (
  video_id      TEXT PRIMARY KEY NOT NULL,
  title         TEXT NOT NULL,
  description   TEXT NOT NULL DEFAULT '',
  published_at  TEXT NOT NULL,
  views         INTEGER,
  dismissed     INTEGER NOT NULL DEFAULT 0 CHECK (dismissed IN (0, 1)),
  first_seen_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- Migration 0003: Common Ground gatherings, applications and private links (Sprint 2).

CREATE TABLE gatherings (
  id                     TEXT PRIMARY KEY NOT NULL,
  number                 INTEGER NOT NULL UNIQUE,        -- Common Ground #1, #2, ...
  title_en               TEXT NOT NULL,
  title_fr               TEXT NOT NULL,
  topic_en               TEXT NOT NULL DEFAULT '',
  topic_fr               TEXT NOT NULL DEFAULT '',
  prompts_en             TEXT NOT NULL DEFAULT '',        -- one prompt question per line
  prompts_fr             TEXT NOT NULL DEFAULT '',
  venue                  TEXT NOT NULL DEFAULT '',
  starts_at              TEXT NOT NULL,                   -- UTC ISO time
  duration_minutes       INTEGER NOT NULL DEFAULT 150 CHECK (duration_minutes BETWEEN 30 AND 480),
  capacity               INTEGER NOT NULL CHECK (capacity BETWEEN 1 AND 500),
  waitlist_limit         INTEGER NOT NULL DEFAULT 20 CHECK (waitlist_limit BETWEEN 0 AND 500),
  applications_open_at   TEXT NOT NULL,                   -- UTC ISO time
  applications_close_at  TEXT NOT NULL,                   -- UTC ISO time
  status                 TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'cancelled')),
  created_by             TEXT REFERENCES team_members(id),
  created_at             TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at             TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- One application per person per gathering. Seat or waitlist is decided in a
-- single INSERT, which D1 runs one at a time, so the cap can never be passed.
CREATE TABLE applications (
  id                    TEXT PRIMARY KEY NOT NULL,
  gathering_id          TEXT NOT NULL REFERENCES gatherings(id) ON DELETE CASCADE,
  person_id             TEXT NOT NULL REFERENCES people(id),
  name                  TEXT NOT NULL,                    -- as typed on this application
  status                TEXT NOT NULL CHECK (status IN ('seated', 'waitlisted', 'cancelled')),
  occupation            TEXT CHECK (occupation IN ('student', 'working', 'looking', 'other')),
  adult_confirmed       INTEGER NOT NULL CHECK (adult_confirmed = 1),
  filming_consent       INTEGER NOT NULL CHECK (filming_consent IN (0, 1)),
  consent_version       TEXT NOT NULL,                    -- exact consent text agreed to
  ground_rules_version  TEXT NOT NULL,
  language              TEXT NOT NULL CHECK (language IN ('en', 'fr')),
  ip_hash               TEXT,                             -- salted hash, for the spam limit only
  created_at            TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at            TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (gathering_id, person_id)
);
CREATE INDEX applications_gathering_status_idx ON applications(gathering_id, status, created_at);
CREATE INDEX applications_ip_hash_idx ON applications(ip_hash, created_at);

-- Private links (ADR 0005). Only a hash of the code is stored.
CREATE TABLE access_links (
  id            TEXT PRIMARY KEY NOT NULL,
  token_hash    TEXT NOT NULL UNIQUE,
  scope_type    TEXT NOT NULL CHECK (scope_type IN ('application', 'guest')),
  scope_id      TEXT NOT NULL,
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  expires_at    TEXT,
  revoked_at    TEXT,
  last_used_at  TEXT
);
CREATE INDEX access_links_scope_idx ON access_links(scope_type, scope_id);

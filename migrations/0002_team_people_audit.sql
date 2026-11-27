-- Migration 0002: team sign-in, people, audit log (Sprint 1).
-- Times are ISO 8601 UTC text. IDs are random UUIDs unless noted.

-- The core team. Only active members can sign in (ADR 0004, ADR 0005).
CREATE TABLE team_members (
  id              TEXT PRIMARY KEY NOT NULL,
  email           TEXT NOT NULL UNIQUE,          -- lowercase Google account email
  name            TEXT NOT NULL,
  role_label      TEXT,                          -- display only; access is equal
  active          INTEGER NOT NULL DEFAULT 1,    -- 0 = removed, cannot sign in
  created_at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  last_sign_in_at TEXT
);

-- Team sessions. The id is the SHA-256 hash of the cookie token, so a leaked
-- database cannot be used to sign in.
CREATE TABLE sessions (
  id              TEXT PRIMARY KEY NOT NULL,
  team_member_id  TEXT NOT NULL REFERENCES team_members(id) ON DELETE CASCADE,
  created_at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  expires_at      TEXT NOT NULL
);
CREATE INDEX sessions_team_member_idx ON sessions(team_member_id);
CREATE INDEX sessions_expires_idx ON sessions(expires_at);

-- One record per real person across guests, applicants and attendees
-- (ARCHITECTURE section 4). Filled from Sprint 2 onwards.
CREATE TABLE people (
  id                 TEXT PRIMARY KEY NOT NULL,
  name               TEXT NOT NULL,
  phone_e164         TEXT UNIQUE,                -- for example +2376XXXXXXXX
  email              TEXT,
  preferred_language TEXT NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en', 'fr')),
  created_at         TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at         TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- Who did what, and when (ADR 0004). Append-only from the app.
CREATE TABLE audit_log (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  at           TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  actor_type   TEXT NOT NULL CHECK (actor_type IN ('team', 'system', 'anonymous')),
  actor_id     TEXT,                             -- team_members.id when actor_type = 'team'
  action       TEXT NOT NULL,                    -- for example auth.sign_in
  target_type  TEXT,
  target_id    TEXT,
  details      TEXT,                             -- small JSON object, no secrets
  ip           TEXT
);
CREATE INDEX audit_log_at_idx ON audit_log(at);
CREATE INDEX audit_log_actor_idx ON audit_log(actor_id);

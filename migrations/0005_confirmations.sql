-- Migration 0005: confirmations, waitlist offers and history (Sprint 3).
-- Only adds columns and one table, so existing rows are untouched.
--
-- How the states combine (applications.status stays seated / waitlisted /
-- cancelled, so the seat allocation in migration 0003 keeps working):
--   seated,     confirmation NULL         has a place
--   seated,     confirmation 'requested'  asked to confirm, no answer yet
--   seated,     confirmation 'confirmed'  confirmed
--   waitlisted, offer_expires_at NULL     on the waitlist
--   waitlisted, offer_expires_at set      offered a freed place, must answer in time
--   cancelled,  ended_reason ...          no longer coming, and why

ALTER TABLE applications ADD COLUMN confirmation TEXT
  CHECK (confirmation IN ('requested', 'confirmed'));
ALTER TABLE applications ADD COLUMN confirmation_requested_at TEXT;
ALTER TABLE applications ADD COLUMN confirmed_at TEXT;
ALTER TABLE applications ADD COLUMN offer_expires_at TEXT;
ALTER TABLE applications ADD COLUMN ended_reason TEXT
  CHECK (ended_reason IN ('cant_come', 'no_answer', 'offer_declined', 'offer_expired', 'team'));
ALTER TABLE applications ADD COLUMN ended_at TEXT;

-- Per gathering: what happens to people who never answer "please confirm"
-- by the day before at 18:00 (decided 27 Nov 2026, default hold).
ALTER TABLE gatherings ADD COLUMN no_answer_policy TEXT NOT NULL DEFAULT 'hold'
  CHECK (no_answer_policy IN ('hold', 'release'));
ALTER TABLE gatherings ADD COLUMN whatsapp_group_url TEXT NOT NULL DEFAULT '';
ALTER TABLE gatherings ADD COLUMN confirmations_started_at TEXT;

-- Everything that happens to an application, for the team's history view.
CREATE TABLE application_events (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  application_id  TEXT NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
  at              TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  event           TEXT NOT NULL,
  actor_type      TEXT NOT NULL CHECK (actor_type IN ('applicant', 'team', 'system')),
  actor_id        TEXT
);
CREATE INDEX application_events_application_idx ON application_events(application_id, at);
CREATE INDEX applications_offer_idx ON applications(gathering_id, offer_expires_at);

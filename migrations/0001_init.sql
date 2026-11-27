-- Migration 0001: bootstrap.
-- A tiny key/value table for app metadata. The health check reads
-- schema_version to prove the database is reachable and migrated.
CREATE TABLE app_meta (
  key   TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

INSERT INTO app_meta (key, value) VALUES ('schema_version', '1');

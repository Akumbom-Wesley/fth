-- Migration 0017: the weekly production rhythm (Sprint 8, part A).
--
-- A production week runs Saturday to Friday:
--   Sat equipment checklist, Sun record, Wed edit, Thu clips, Fri release.

CREATE TABLE production_weeks (
  id          TEXT PRIMARY KEY NOT NULL,
  week_start  TEXT NOT NULL UNIQUE,                 -- the Saturday, YYYY-MM-DD
  guest_id    TEXT REFERENCES guests(id) ON DELETE SET NULL,  -- who is recorded this week
  notes       TEXT NOT NULL DEFAULT '',
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- One row per milestone done. done_by NULL: ticked by the system.
CREATE TABLE production_ticks (
  week_id    TEXT NOT NULL REFERENCES production_weeks(id) ON DELETE CASCADE,
  milestone  TEXT NOT NULL CHECK (milestone IN ('record', 'edit', 'clips', 'release')),
  done_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  done_by    TEXT REFERENCES team_members(id),
  PRIMARY KEY (week_id, milestone)
);

-- The Saturday equipment list. The team edits it; removed items are kept
-- (active = 0) so past weeks still show what was ticked.
CREATE TABLE checklist_items (
  id      TEXT PRIMARY KEY NOT NULL,
  label   TEXT NOT NULL,
  sort    INTEGER NOT NULL DEFAULT 0,
  active  INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1))
);

CREATE TABLE checklist_ticks (
  week_id  TEXT NOT NULL REFERENCES production_weeks(id) ON DELETE CASCADE,
  item_id  TEXT NOT NULL REFERENCES checklist_items(id) ON DELETE CASCADE,
  done_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  done_by  TEXT REFERENCES team_members(id),
  PRIMARY KEY (week_id, item_id)
);

INSERT INTO checklist_items (id, label, sort) VALUES
  ('mics',   'Microphones charged and working', 0),
  ('usb',    'USB cables and adapters', 1),
  ('stands', 'Stands', 2),
  ('lights', 'Lights', 3),
  ('phones', '30 GB free on each phone', 4);

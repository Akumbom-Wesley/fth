-- Migration 0009: public guest profiles (Sprint 4 addition, 28 Nov 2026).
-- Each guest gets a page at /guests/<slug> with a photo, profile details
-- and links people can follow, each with a short description.

ALTER TABLE guests ADD COLUMN slug TEXT;
ALTER TABLE guests ADD COLUMN organisation TEXT NOT NULL DEFAULT '';
ALTER TABLE guests ADD COLUMN photo_key TEXT;          -- file in the MEDIA bucket (R2)
ALTER TABLE guests ADD COLUMN photo_updated_at TEXT;   -- for cache-busting the photo address
CREATE UNIQUE INDEX guests_slug_idx ON guests(slug);

-- Links to follow the guest or their organisation (Instagram, LinkedIn,
-- website...). The kind is worked out from the address, for the icon.
CREATE TABLE guest_links (
  id           TEXT PRIMARY KEY NOT NULL,
  guest_id     TEXT NOT NULL REFERENCES guests(id) ON DELETE CASCADE,
  label        TEXT NOT NULL,               -- e.g. "AFRIQ on Instagram"
  url          TEXT NOT NULL,
  description  TEXT NOT NULL DEFAULT '',    -- e.g. "Concours preparation and creative services"
  sort         INTEGER NOT NULL DEFAULT 0,
  created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX guest_links_guest_idx ON guest_links(guest_id, sort);

-- Addresses for the first five guests.
UPDATE guests SET slug = 'ryan-king' WHERE id = 'seed-guest-ep01' AND slug IS NULL;
UPDATE guests SET slug = 'wesley-afanyu' WHERE id = 'seed-guest-ep02' AND slug IS NULL;
UPDATE guests SET slug = 'fonguong-edrick' WHERE id = 'seed-guest-ep03' AND slug IS NULL;
UPDATE guests SET slug = 'silas-fomishi' WHERE id = 'seed-guest-ep04' AND slug IS NULL;
UPDATE guests SET slug = 'che-dilan-achidi', organisation = 'AFRIQ'
  WHERE id = 'seed-guest-ep05' AND slug IS NULL;

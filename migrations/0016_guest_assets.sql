-- Migration 0016: the guest's promo pack and photos (Sprint 7, part B).
--
-- Posters, quote cards, the scripture card and session photos, uploaded by
-- the team and shown on the guest's private page.

CREATE TABLE guest_assets (
  id          TEXT PRIMARY KEY NOT NULL,
  guest_id    TEXT NOT NULL REFERENCES guests(id) ON DELETE CASCADE,
  kind        TEXT NOT NULL CHECK (kind IN ('poster', 'quote', 'scripture', 'photo')),
  media_key   TEXT NOT NULL,           -- R2 key (or "db/..." when R2 is off)
  sort        INTEGER NOT NULL DEFAULT 0,
  created_by  TEXT REFERENCES team_members(id),
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX guest_assets_guest_idx ON guest_assets(guest_id, kind, sort);

-- When the guest sees each group: 'now', or once their episode is published.
ALTER TABLE guests ADD COLUMN promo_visible TEXT NOT NULL DEFAULT 'published'
  CHECK (promo_visible IN ('now', 'published'));
ALTER TABLE guests ADD COLUMN photos_visible TEXT NOT NULL DEFAULT 'now'
  CHECK (photos_visible IN ('now', 'published'));
-- Optional Google Drive folder for big photo sets.
ALTER TABLE guests ADD COLUMN drive_url TEXT NOT NULL DEFAULT '';

INSERT INTO message_templates (key, label, body_en, body_fr) VALUES
(
  'guest_promo',
  'Guest: your episode and promo pack',
  'Hi {name}, your episode of Further Than Here is out! Your posters, cards and photos are ready to download and share: {link}',
  'Bonjour {name}, votre épisode de Further Than Here est en ligne ! Vos affiches, cartes et photos sont prêtes à télécharger et à partager : {link}'
);

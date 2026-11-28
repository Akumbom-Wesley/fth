-- Migration 0010: the first five guests' real photos (28 Nov 2026).
-- They ship with the site in public/images/guests/. A key starting with "public/"
-- means "a file that ships with the site"; uploads made in Team > Guests
-- go to R2 and replace these. Only fills guests that have no photo yet.
UPDATE guests SET photo_key = 'public/images/guests/ryan-king.webp', photo_updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id = 'seed-guest-ep01' AND photo_key IS NULL;
UPDATE guests SET photo_key = 'public/images/guests/wesley-afanyu.webp', photo_updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id = 'seed-guest-ep02' AND photo_key IS NULL;
UPDATE guests SET photo_key = 'public/images/guests/fonguong-edrick.webp', photo_updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id = 'seed-guest-ep03' AND photo_key IS NULL;
UPDATE guests SET photo_key = 'public/images/guests/silas-fomishi.webp', photo_updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id = 'seed-guest-ep04' AND photo_key IS NULL;
UPDATE guests SET photo_key = 'public/images/guests/che-dilan-achidi.webp', photo_updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id = 'seed-guest-ep05' AND photo_key IS NULL;

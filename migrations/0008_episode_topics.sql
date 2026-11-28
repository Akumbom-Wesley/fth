-- Migration 0008: a topic per episode, for the filters on /episodes.
-- '' means "no topic yet". The team changes topics in Team > Episodes.
ALTER TABLE episodes ADD COLUMN topic TEXT NOT NULL DEFAULT ''
  CHECK (topic IN ('', 'business', 'tech', 'education', 'growth', 'faith', 'arts'));

-- A first guess for EP01 to EP05, from their titles and descriptions.
UPDATE episodes SET topic = 'growth' WHERE id = 'seed-ep01' AND topic = '';
UPDATE episodes SET topic = 'growth' WHERE id = 'seed-ep02' AND topic = '';
UPDATE episodes SET topic = 'tech' WHERE id = 'seed-ep03' AND topic = '';
UPDATE episodes SET topic = 'education' WHERE id = 'seed-ep04' AND topic = '';
UPDATE episodes SET topic = 'business' WHERE id = 'seed-ep05' AND topic = '';

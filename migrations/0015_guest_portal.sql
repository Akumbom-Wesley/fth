-- Migration 0015: the guest page (Sprint 7, part A).
--
-- Each guest's private link (/r/<code>) becomes their guest page: the
-- recording details, how to prepare, and an "I'll be there" button.

ALTER TABLE guests ADD COLUMN recording_time TEXT;                 -- HH:MM, Bamenda time
ALTER TABLE guests ADD COLUMN venue TEXT NOT NULL DEFAULT '';
ALTER TABLE guests ADD COLUMN venue_map_url TEXT NOT NULL DEFAULT '';
ALTER TABLE guests ADD COLUMN bring TEXT NOT NULL DEFAULT '';      -- what to bring, one per line
ALTER TABLE guests ADD COLUMN brief TEXT NOT NULL DEFAULT '';      -- what the conversation is about
ALTER TABLE guests ADD COLUMN questions TEXT NOT NULL DEFAULT '';  -- question guide, one per line
ALTER TABLE guests ADD COLUMN share_questions INTEGER NOT NULL DEFAULT 0
  CHECK (share_questions IN (0, 1));
-- Set when the guest taps "I'll be there". Cleared when the date or time changes.
ALTER TABLE guests ADD COLUMN confirmed_at TEXT;

INSERT INTO message_templates (key, label, body_en, body_fr) VALUES
(
  'guest_page',
  'Guest: your guest page',
  'Hi {name}, here is your page for the Further Than Here recording on {date}: the time, the place and how to prepare. Please tap "I''ll be there" to confirm: {link}',
  'Bonjour {name}, voici votre page pour l''enregistrement de Further Than Here le {date} : l''heure, le lieu et comment vous préparer. Merci de toucher « Je serai là » pour confirmer : {link}'
);

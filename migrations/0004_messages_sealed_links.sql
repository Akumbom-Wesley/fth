-- Migration 0004: message templates, the WhatsApp send queue, and private
-- links the team can resend (Sprint 3, ADR 0016).

-- The link's code, encrypted with LINK_KEY (a Cloudflare secret). The hash
-- stays the way links are checked; this copy only lets the team resend the
-- same link. NULL for links made before this migration or without a key.
ALTER TABLE access_links ADD COLUMN token_sealed TEXT;

-- Editable messages in English and French with {placeholders}.
CREATE TABLE message_templates (
  key         TEXT PRIMARY KEY NOT NULL,
  label       TEXT NOT NULL,
  body_en     TEXT NOT NULL,
  body_fr     TEXT NOT NULL,
  version     INTEGER NOT NULL DEFAULT 1,
  updated_by  TEXT REFERENCES team_members(id),
  updated_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- One bulk send, so progress can be followed ("4 of 12 sent").
CREATE TABLE message_batches (
  id            TEXT PRIMARY KEY NOT NULL,
  label         TEXT NOT NULL,
  template_key  TEXT NOT NULL REFERENCES message_templates(key),
  created_by    TEXT REFERENCES team_members(id),
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- One message to one person (ARCHITECTURE section 7). The body is stored as
-- sent, except that {link} stays a placeholder: the private link is filled in
-- only when the team opens WhatsApp, so the database never holds it readable.
CREATE TABLE outbound_messages (
  id                TEXT PRIMARY KEY NOT NULL,
  person_id         TEXT NOT NULL REFERENCES people(id),
  application_id    TEXT REFERENCES applications(id) ON DELETE CASCADE,
  template_key      TEXT NOT NULL REFERENCES message_templates(key),
  template_version  INTEGER NOT NULL,
  language          TEXT NOT NULL CHECK (language IN ('en', 'fr')),
  body              TEXT NOT NULL,
  channel           TEXT NOT NULL DEFAULT 'wa_link' CHECK (channel IN ('wa_link', 'wa_cloud_api')),
  status            TEXT NOT NULL DEFAULT 'queued'
                    CHECK (status IN ('queued', 'opened', 'sent', 'skipped', 'not_on_whatsapp')),
  batch_id          TEXT REFERENCES message_batches(id),
  created_by        TEXT REFERENCES team_members(id),
  created_at        TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  opened_at         TEXT,
  done_at           TEXT,
  done_by           TEXT REFERENCES team_members(id)
);
CREATE INDEX outbound_messages_status_idx ON outbound_messages(status, created_at);
CREATE INDEX outbound_messages_batch_idx ON outbound_messages(batch_id);
CREATE INDEX outbound_messages_application_idx ON outbound_messages(application_id);

-- Starting templates. The team edits them in Team > Messages.
INSERT INTO message_templates (key, label, body_en, body_fr) VALUES
(
  'cg_link',
  'Common Ground: private link',
  'Hi {name}, here is your private link for FTH Common Ground #{number} on {date}. Open it any time to check your place: {link}',
  'Bonjour {name}, voici votre lien privé pour FTH Common Ground #{number} le {date}. Ouvrez-le à tout moment pour voir votre place : {link}'
),
(
  'cg_confirm_request',
  'Common Ground: please confirm',
  'Hi {name}, FTH Common Ground #{number} is on {date} at {venue}. Please tell us if you are still coming, using your private link: {link}',
  'Bonjour {name}, FTH Common Ground #{number} a lieu le {date} à {venue}. Merci de nous dire si vous venez toujours, avec votre lien privé : {link}'
),
(
  'cg_offer',
  'Common Ground: a place has opened',
  'Hi {name}, good news: a place has opened for you at FTH Common Ground #{number} on {date}. You have 12 hours to accept it here: {link}',
  'Bonjour {name}, bonne nouvelle : une place s''est libérée pour vous à FTH Common Ground #{number} le {date}. Vous avez 12 heures pour l''accepter ici : {link}'
),
(
  'cg_confirmed',
  'Common Ground: you are confirmed',
  'Thanks {name}, you are confirmed for FTH Common Ground #{number} on {date} at {venue}. Join the gathering''s WhatsApp group here: {group}',
  'Merci {name}, votre place est confirmée pour FTH Common Ground #{number} le {date} à {venue}. Rejoignez le groupe WhatsApp de la rencontre ici : {group}'
);

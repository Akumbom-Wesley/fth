-- Migration 0012: reviews from guests and listeners (Sprint 5).
-- Nothing is public until a team member approves it.

CREATE TABLE reviews (
  id             TEXT PRIMARY KEY NOT NULL,
  source         TEXT NOT NULL CHECK (source IN ('guest', 'listener')),
  episode_id     TEXT REFERENCES episodes(id) ON DELETE SET NULL,
  guest_id       TEXT REFERENCES guests(id) ON DELETE CASCADE,  -- set for guest reviews
  display_name   TEXT NOT NULL,                  -- the name shown with the review
  rating         INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  body           TEXT NOT NULL DEFAULT '',        -- the review people may see
  private_note   TEXT NOT NULL DEFAULT '',        -- guests only: for the team, never shown
  show_photo     INTEGER NOT NULL DEFAULT 0 CHECK (show_photo IN (0, 1)),  -- guest consent
  language       TEXT NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'fr')),
  status         TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'hidden')),
  featured       INTEGER NOT NULL DEFAULT 0 CHECK (featured IN (0, 1)),
  ip_hash        TEXT,                            -- listeners: salted hash, for the spam limit
  decided_by     TEXT REFERENCES team_members(id),
  decided_at     TEXT,
  created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX reviews_status_idx ON reviews(status, created_at);
CREATE INDEX reviews_episode_idx ON reviews(episode_id, status);
CREATE INDEX reviews_ip_idx ON reviews(ip_hash, created_at);
-- One review per guest per episode; sending the form again updates it.
CREATE UNIQUE INDEX reviews_guest_episode_idx ON reviews(guest_id, episode_id);

INSERT INTO message_templates (key, label, body_en, body_fr) VALUES
(
  'guest_review_request',
  'Guest: please leave a review',
  'Hi {name}, thank you again for being on Further Than Here. Would you leave a short review of your experience? It takes a minute and helps others say yes: {link}',
  'Bonjour {name}, merci encore d''avoir été sur Further Than Here. Pourriez-vous laisser un court avis sur votre expérience ? Cela prend une minute et aide d''autres invités à dire oui : {link}'
);

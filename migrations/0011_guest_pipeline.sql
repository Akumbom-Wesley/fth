-- Migration 0011: the guest pipeline and guest requests (Sprint 5).
--
-- Pipeline: prospect -> request_sent -> accepted / declined / no_reply
--           -> scheduled -> recorded -> released
-- Phone numbers live on people (people.phone_e164), linked by guests.person_id.

ALTER TABLE guests ADD COLUMN status TEXT NOT NULL DEFAULT 'prospect'
  CHECK (status IN ('prospect', 'request_sent', 'accepted', 'declined', 'no_reply',
                    'scheduled', 'recorded', 'released'));
ALTER TABLE guests ADD COLUMN email TEXT NOT NULL DEFAULT '';
ALTER TABLE guests ADD COLUMN language TEXT NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'fr'));
ALTER TABLE guests ADD COLUMN notes TEXT NOT NULL DEFAULT '';       -- team only
ALTER TABLE guests ADD COLUMN proposed_date TEXT;                   -- YYYY-MM-DD, sent in the request
ALTER TABLE guests ADD COLUMN recording_date TEXT;                  -- YYYY-MM-DD, once scheduled
CREATE INDEX guests_status_idx ON guests(status, updated_at);

-- Everything that happens to a guest, for their history.
CREATE TABLE guest_events (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  guest_id   TEXT NOT NULL REFERENCES guests(id) ON DELETE CASCADE,
  at         TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  event      TEXT NOT NULL,          -- e.g. "status:accepted", "request_queued", "created"
  actor_id   TEXT REFERENCES team_members(id)
);
CREATE INDEX guest_events_guest_idx ON guest_events(guest_id, at);

-- Guest requests go through the same WhatsApp send queue.
ALTER TABLE outbound_messages ADD COLUMN guest_id TEXT REFERENCES guests(id) ON DELETE CASCADE;
CREATE INDEX outbound_messages_guest_idx ON outbound_messages(guest_id);

-- Guests whose episode is out are released.
UPDATE guests SET status = 'released'
  WHERE id IN (SELECT guest_id FROM episodes WHERE status = 'published' AND guest_id IS NOT NULL);

INSERT INTO message_templates (key, label, body_en, body_fr) VALUES
(
  'guest_request_single',
  'Guest request (with a date)',
  'Hi {name}, I''m Duke, host of Further Than Here, a podcast from Bamenda where we sit down with people who are further along the road. We would love to have you as a guest. Would {date} work for a recording? You can see the show here: https://www.youtube.com/@FurtherThanHere',
  'Bonjour {name}, je suis Duke, animateur de Further Than Here, un podcast de Bamenda où nous recevons des personnes qui sont plus loin sur le chemin. Nous aimerions beaucoup vous recevoir. Est-ce que le {date} vous conviendrait pour un enregistrement ? Vous pouvez voir l''émission ici : https://www.youtube.com/@FurtherThanHere'
),
(
  'guest_request_batch',
  'Guest request (no date)',
  'Hi {name}, I''m Duke, host of Further Than Here, a podcast from Bamenda where we sit down with people who are further along the road. We would love to have you as a guest. Could we find a date that works for you? You can see the show here: https://www.youtube.com/@FurtherThanHere',
  'Bonjour {name}, je suis Duke, animateur de Further Than Here, un podcast de Bamenda où nous recevons des personnes qui sont plus loin sur le chemin. Nous aimerions beaucoup vous recevoir. Pourrions-nous trouver une date qui vous convient ? Vous pouvez voir l''émission ici : https://www.youtube.com/@FurtherThanHere'
);

-- Migration 0007: the episodes already on YouTube (EP01 to EP05), so the site
-- shows them from the first deploy. Summaries are filled in from YouTube on
-- the next sync. The trailer is set aside, not an episode.
-- INSERT OR IGNORE: anything the team already created is left alone.

INSERT OR IGNORE INTO youtube_videos (video_id, title, published_at, dismissed) VALUES
  ('g50mOf7AyTc', 'Welcome to Further Than Here | The Conversations Start Here', '2026-09-07T19:52:39.000Z', 1),
  ('_FJVcZJme1w', 'From Addiction To Freedom | Ryan King''s Story of Staying Free', '2026-09-23T17:00:08.000Z', 0),
  ('UoI3VwDHYpY', 'Forget Motivation. Build a Reading Habit That Lasts | Wesley Afanyu', '2026-10-07T17:00:28.000Z', 0),
  ('u72AZfv42Eo', 'Building Tech Here | Fonguong Edrick', '2026-10-29T17:06:56.000Z', 0),
  ('k2yCobLApp0', 'From Setback To Serving Thousands | Silas Fomishi', '2026-11-04T16:59:35.000Z', 0),
  ('worabFtisfQ', 'The Making of a Founder | Che Dilan Achidi', '2026-11-27T17:00:33.000Z', 0);

INSERT OR IGNORE INTO guests (id, name, role) VALUES
  ('seed-guest-ep01', 'Ryan King', ''),
  ('seed-guest-ep02', 'Wesley Afanyu', ''),
  ('seed-guest-ep03', 'Fonguong Edrick', ''),
  ('seed-guest-ep04', 'Silas Fomishi', ''),
  ('seed-guest-ep05', 'Che Dilan Achidi', 'Founder, AFRIQ');

INSERT OR IGNORE INTO episodes (id, number, slug, title, guest_id, youtube_video_id, released_on, status) VALUES
  ('seed-ep01', 1, '1-from-addiction-to-freedom', 'From Addiction To Freedom', 'seed-guest-ep01', '_FJVcZJme1w', '2026-09-23', 'published'),
  ('seed-ep02', 2, '2-forget-motivation-build-a-reading-habit-that-lasts', 'Forget Motivation. Build a Reading Habit That Lasts', 'seed-guest-ep02', 'UoI3VwDHYpY', '2026-10-07', 'published'),
  ('seed-ep03', 3, '3-building-tech-here', 'Building Tech Here', 'seed-guest-ep03', 'u72AZfv42Eo', '2026-10-29', 'published'),
  ('seed-ep04', 4, '4-from-setback-to-serving-thousands', 'From Setback To Serving Thousands', 'seed-guest-ep04', 'k2yCobLApp0', '2026-11-04', 'published'),
  ('seed-ep05', 5, '5-the-making-of-a-founder', 'The Making of a Founder', 'seed-guest-ep05', 'worabFtisfQ', '2026-11-27', 'published');

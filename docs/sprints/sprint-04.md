# Sprint 4: Episodes and the public website

- Dates: 28 Nov to 5 Dec 2026
- Status: **In progress** (approved 28 Nov 2026)
- Goal: **anyone can find Further Than Here online, watch every episode on a fast, clean site in English or French, and the team adds episodes in minutes because videos come in from YouTube on their own.**

## Backlog

| # | Item | Notes |
|---|---|---|
| 4.1 | **Episodes in the team area** | Number, title, guest name, role and short bio, summary, release date, YouTube video, draft or published. French summary optional |
| 4.2 | **Videos from YouTube** | The channel's list of full-length videos is read every hour (no API key). **Shorts are never listed.** **Every new full-length video becomes a published episode automatically** (number, title, guest, summary and date from YouTube). The team edits details or hides an episode. EP01 to EP05 are added by migration 0007, without the trailer |
| 4.3 | **Home page** | What FTH is, the latest episode, recent episodes, Common Ground, and links to YouTube and WhatsApp |
| 4.4 | **Episodes list and episode pages** | `/episodes` and `/episodes/<number-and-name>`. The YouTube player loads only when tapped, so the page stays light on mobile data |
| 4.5 | **About page** | The mission, Listen. Model. Grow., the host, and how to suggest a guest. Wording drafted for Akumbom to approve |
| 4.6 | **Navigation and search basics** | Header links (Episodes, Common Ground, About), page titles and descriptions, share previews, a sitemap and robots.txt |

## Acceptance criteria (Akumbom checks these on the test address, then production)
- [ ] New YouTube videos appear in the team area without anyone typing them in.
- [ ] A new full-length video becomes a published episode on its own, and the team can edit or hide it.
- [ ] The home page shows the latest published episode and recent ones, in English and French.
- [ ] `/episodes` lists every published episode, newest first. Drafts never appear.
- [ ] An episode page shows the guest, the summary and a video that only loads when tapped.
- [ ] Every page works at 360 px on a phone and on desktop, and stays under the 200 KB first-load budget.
- [ ] Sharing an episode link on WhatsApp shows a proper preview (title, picture).
- [ ] The About page reads well in both languages.

## Decisions (28 Nov 2026)
- **Podcast first:** S4 to S7 are the podcast side. Common Ground resumes after (see the backlog in README.md).
- **Website before guests:** episodes and the public site come first, guest pipeline and requests in Sprint 5.
- **YouTube without a key, full videos only:** we read the public feed of the channel's long-videos playlist (`UULFJrJ_BbEMLNDL-KbP42B9eA`, channel `UCJrJ_BbEMLNDL-KbP42B9eA`). It lists the latest 15 full-length videos and never Shorts (Akumbom, 28 Nov 2026: "no shorts"). Subscriber counts need the YouTube Data API and come with the dashboard in Sprint 7.
- **Episodes publish themselves** (28 Nov 2026, after review): waiting for the team to turn each video into an episode left the site empty. Now every new full-length video is published automatically, and public pages check YouTube if the last check is more than 6 hours old.
- **Episodes page** (28 Nov 2026, after review): search by guest name or episode title, newest or oldest first, and pages of 6. Topic filters were tried and removed at Akumbom's request; the unused `episodes.topic` column from migration 0008 stays empty.
- **Guest profiles** (28 Nov 2026, added at Akumbom's request): a public Guests page and a profile for each guest at `/guests/<name>`, with photo, role, organisation, bio and links to follow them and their organisation, each with a short description. The team edits these in Team > Guests. Photos are stored in Cloudflare R2 (bucket `fth-media`, previews `fth-media-preview`), served from `/media/...`. Without a photo, the episode picture is used.
- **Phones** (28 Nov 2026): nothing may make a page scroll sideways; buttons go full width and wrap on phones; on the home hero the artwork fades out above the words.
- **Episode text is in English** (the podcast is English only). A French summary is optional; the site's own words are in both languages.

## Review
_(at sprint end)_

## Retro
_(at sprint end)_

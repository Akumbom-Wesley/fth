# Sprint 6: Website content manager

- Dates: 30 Nov to 7 Dec 2026
- Status: **Closed** (approved 30 Nov 2026, accepted 17 Dec 2026)
- Goal: **the team changes any text on the public website, in English and French, without a developer: draft it, preview it on the real page, publish it, and undo it if needed ("no static content").**

## Backlog

| # | Item | Notes |
|---|---|---|
| 6.1 | **Every public text editable** | Team > Website, grouped by page. English and French side by side, with the current wording filled in. A text nobody edited keeps the shipped wording |
| 6.2 | **Draft, preview, publish** | Saves are drafts. Preview turns on drafts for that team member only, with a banner on the public pages. Publish puts them live |
| 6.3 | **History and undo** | Every publish is kept with who and when. Any earlier version comes back as a draft. "Back to original" returns to the shipped wording |
| 6.4 | **Home page choices** | Featured episode in the hero (or the latest), show or hide the guest ribbons and the reviews wall |
| 6.5 | **Images** | Upload and replace site images (About photo, share picture). Needs Cloudflare R2 |
| 6.6 | **Contact details** | WhatsApp number, email and YouTube link edited in one place |

## Acceptance criteria (Akumbom checks these on the test address, then production)
- [x] Editing a home page text and previewing shows the change only to the team, with the preview banner.
- [x] Publishing puts it live for everyone, in both languages.
- [x] A text that loses a required {placeholder} is refused with a clear message.
- [x] An earlier version can be brought back, and "Back to original" restores the shipped wording.
- [x] Every change is in the audit log.

## Decisions (30 Nov 2026)
- **Team-area words, form labels and error messages for the team stay in code.** The editor covers everything the public sees.
- **Edited texts are stored per key** (`site_texts`), with `NULL` meaning the shipped wording, so new texts added in code appear automatically.
- **An edited text must keep the original's {placeholders}**, so names, dates and links keep filling in.
- **Split:** PR A is texts (6.1 to 6.3); PR B is home choices, contact details and images (6.4 to 6.6).
- **Images** (17 Dec 2026): Cloudflare R2 for uploads (free up to 10 GB, no download fees); the database holds images up to 1.5 MB when R2 is not available.

## Review
Akumbom merged PR #18 (texts) and PR #19 (logos, menus, home layout, contact and social links, announcement bar, image library). At his request the scope grew from texts to "everything that can be made dynamic": logos, menu order and visibility, home section order, the featured episode, the About photo, contact and social links and an announcement bar. Cloudflare R2 was switched on (17 Dec 2026): buckets `fth-media` and `fth-media-preview` (location WEUR) are bound as `MEDIA`. Uploads now go to R2 (up to 8 MB); images already stored in the database keep working. Sprint accepted.

## Retro
- **Went well:** one draft, preview and publish flow serves both texts and settings, so the team learns it once. The site never depends on the CMS loading: it falls back to the built-in wording and defaults.
- **Didn't go well:** part B sat on a branch without a PR while waiting for part A, which was confusing ("where is part B?").
- **What we change:** always open the PR as soon as the work is ready. If it depends on another PR, say so in its description.

## Carried into Sprint 7
- Guest Tracker import, once the CSV is shared.
- Before announcing: domain, Google sign-in app, approval of the Common Ground texts (now editable in the Website CMS).

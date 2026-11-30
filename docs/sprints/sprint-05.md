# Sprint 5: Guests, requests and reviews

- Dates: 29 Nov to 6 Dec 2026
- Status: **Closed** (approved 28 Nov 2026, accepted 30 Nov 2026)
- Goal: **the team tracks every guest from first contact to release and sends requests one at a time or in bulk, and the website shows reviews from guests and listeners that the team has approved.**

## Backlog

| # | Item | Notes |
|---|---|---|
| 5.1 | **Guest records** | WhatsApp number, email, language, team notes, proposed and recording dates, on top of the profile from Sprint 4. The first five guests start as Released |
| 5.2 | **Pipeline board** | Prospects, Request sent, Accepted, Scheduled, Recorded, Released, Declined or no reply. Move a guest from their card; every move is in their history |
| 5.3 | **Single request** | From a guest's page: with a proposed date if set (`guest_request_single`), otherwise asking them to suggest one (`guest_request_batch`). Goes through the send queue |
| 5.4 | **Bulk requests** | Paste `Name, phone` rows or spreadsheet columns. Numbers checked; repeats blocked; existing, declined and past guests flagged and unticked. Preview each message, then queue them as one batch |
| 5.5 | **Guest Tracker import** | Waiting for the CSV. Bulk requests can be used to paste the list in the meantime |
| 5.6 | **Guest reviews** | Private link per guest to a short form: stars, comment, public review with consent |
| 5.7 | **Listener reviews** | "Leave a review" form on episode pages, with spam protection |
| 5.8 | **Approving reviews** | Approve, hide, feature on the home page; nothing public until approved |
| 5.9 | **Showing reviews** | Reviews wall on the home page; approved reviews and average rating on episode pages |

## Acceptance criteria (Akumbom checks these on the test address, then production)
- [x] The team can add a prospect, move guests across the board, and see each guest's history.
- [x] A single request opens WhatsApp from the send queue with the guest's first name, in their language, with the proposed date if set.
- [x] A pasted list of 10 people is checked, flagged and previewed, and the ticked ones are queued as one batch.
- [x] A guest can leave a review through their private link; a listener can leave one on an episode page.
- [x] Nothing appears publicly until a team member approves it.
- [x] Approved reviews show on the home page and on their episode page, in both languages.

## Decisions (28 Nov 2026)
- **Reviews from guests and listeners.** Guests through a private link, listeners through a form on episode pages with the same spam protection as the Common Ground form.
- **Order:** guests and reviews (this sprint), then the website content manager (Sprint 6), then the guest portal and production.
- **Everything on the website editable** from Sprint 6 ("no static content").
- **Split:** PR A is the pipeline and requests; PR B is reviews.

## Review
Akumbom tested both PRs (#16, #17) on desktop and phone and merged them by 30 Nov 2026. Beyond the plan, the sprint also delivered a team area redesign: a foldable side menu (drawer on phones), a permanent top bar with search and the time, Back buttons, a dashboard Overview with coloured statistics and quick actions, and a GitHub-style guest board cut down to four columns. The Guest Tracker import (5.5) is still waiting for the CSV. Sprint accepted.

## Retro
- **Went well:** the send queue from Sprint 3 carried guest requests and review requests with no new plumbing. Reviews went from form to website with approval in one PR.
- **Didn't go well:** the first versions of the board and the Overview had too many columns and too much text; several rounds were spent cutting back. Scripted edits stripped backslashes from regular expressions more than once.
- **What we change:** start team screens with the fewest columns and words that do the job, and add only when asked. Edit code with regular expressions directly, not through scripts.

## Carried into Sprint 6
- Guest Tracker import, once the CSV is shared.
- Switch on Cloudflare R2 (guest photo uploads; site images in Sprint 6).

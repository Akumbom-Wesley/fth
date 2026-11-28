# Sprint 5: Guests, requests and reviews

- Dates: 29 Nov to 6 Dec 2026
- Status: **In progress** (approved 28 Nov 2026)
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
- [ ] The team can add a prospect, move guests across the board, and see each guest's history.
- [ ] A single request opens WhatsApp from the send queue with the guest's first name, in their language, with the proposed date if set.
- [ ] A pasted list of 10 people is checked, flagged and previewed, and the ticked ones are queued as one batch.
- [ ] A guest can leave a review through their private link; a listener can leave one on an episode page.
- [ ] Nothing appears publicly until a team member approves it.
- [ ] Approved reviews show on the home page and on their episode page, in both languages.

## Decisions (28 Nov 2026)
- **Reviews from guests and listeners.** Guests through a private link, listeners through a form on episode pages with the same spam protection as the Common Ground form.
- **Order:** guests and reviews (this sprint), then the website content manager (Sprint 6), then the guest portal and production.
- **Everything on the website editable** from Sprint 6 ("no static content").
- **Split:** PR A is the pipeline and requests; PR B is reviews.

## Review
_(at sprint end)_

## Retro
_(at sprint end)_

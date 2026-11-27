# Sprint 2: Common Ground, apply

- Dates: 27 Nov to 4 Dec 2026
- Status: **Closed** (approved 27 Nov 2026, accepted 27 Nov 2026)
- Goal: **the team can set up a gathering, and people can apply for a place on their phone in English or French. Places go first come, first served up to the cap, then to a waitlist. Each applicant gets a private link to check their status.**

Applications do **not** open to the public this sprint. That waits for the domain, the privacy notice being final, and Sprints 3 to 6 (ADR 0011).

## Backlog

| # | Item | Notes |
|---|---|---|
| 2.1 | **Database:** `gatherings`, `applications`, `access_links` (migration 0003) | Follows ARCHITECTURE section 4. Applicants are also `people`, matched by phone number |
| 2.2 | **Admin: set up a gathering** | Title, date and time, venue, number of places, when applications open and close, topic and prompt questions in English and French, status (draft, open, closed) |
| 2.3 | **Admin: see applications** | Per gathering: seated and waitlisted lists with filming consent and applied time, counts, and a "New link" button. Links are stored hashed, so the team can't see an old link: the button issues a fresh one (shown once) and the old one stops working. Viewing it is recorded in the audit log |
| 2.4 | **Public Common Ground page** at `/common-ground` (and `/fr/common-ground`) | What Common Ground is, the next gathering, and an Apply button. Shows "applications not open yet", "full, join the waitlist" or "closed" as needed |
| 2.5 | **Application form** | One short page, English and French. Works even if JavaScript hasn't loaded. Every check happens on the server |
| 2.6 | **First come, first served** | Seat or waitlist decided in one database step, so two people can never get the last place. Applying twice with the same number does not create a duplicate. For privacy, the form only says the number has already applied and to use the private link (it never shows someone else's status) |
| 2.7 | **Private applicant link** at `/a/<code>` | Shows status ("You have a place" or "You're number 4 on the waitlist"), the gathering details and what happens next. The code is stored hashed. The page is never indexed or cached |
| 2.8 | **Privacy notice** at `/privacy` (and `/fr/privacy`) | Plain language: what we collect, why, who sees it, how long we keep it, how to ask for deletion. Linked from the form |
| 2.9 | **Spam protection** | A hidden trap field and a limit on how many applications one connection can send per hour |
| 2.10 | **Tests** | Unit tests in CI for validation, phone numbers and seat allocation (50 applications for 10 places gives exactly 10). No automated browser tests: each PR lists test steps and the host tests on their own phone and laptop |

## Acceptance criteria (checked on the preview, then production)
- [x] A team member can create a gathering in English and French, and edit it.
- [x] `/common-ground` shows the gathering and the right state (not open yet, open, full, closed) in both languages.
- [x] The form works on a 360px phone, and with JavaScript turned off.
- [x] Wrong input gets a clear message next to the field, in the page's language, and nothing typed is lost.
- [x] With 3 places, the first 3 applicants get a place and the 4th is told they're number 1 on the waitlist.
- [x] Sending 50 applications at the same moment for 10 places gives exactly 10 places. (Checked by a unit test in CI, which runs the real seat allocation SQL.)
- [x] Applying again with the same number creates no duplicate and reveals nothing about the existing application.
- [x] The private link shows the right status, and a wrong or changed link shows a polite "not found".
- [x] The team sees every application with its consent choice, and viewing the list is in the audit log.
- [x] The privacy notice exists in both languages and is linked from the form.
- [x] Public pages stay under the 200 KB first-load budget. (About 125 KB compressed for `/common-ground`, from the build output.)

## Decisions (27 Nov 2026)
- Form asks: name, WhatsApp number, 18 or older, what they do (optional: student, working, looking for work, other), filming consent, ground rules.
- Phone: Cameroon by default, with a country-code dropdown for any other country. Numbers are checked with `libphonenumber-js` and stored in international format (+237...).
- Waitlist: up to 20 per gathering. After that the gathering shows as full.
- Testing: no automated browser tests. Each PR ends with "How to test" steps, and the host checks them on their own devices. Unit tests in CI stay.
- Database migrations now run in the build step (`scripts/build.mjs`), which Cloudflare runs for every branch. Preview builds had stopped running our deploy command, so the preview database missed migration 0003.
- Retention: as proposed in ARCHITECTURE section 9.5. This goes into the privacy notice.
- Spam limit: at most 5 applications per hour from one connection. Connection addresses are stored only as a salted hash.

## Texts Akumbom must approve before applications open
I'll draft these in plain English and French in the first PR, for you to edit:
- The filming consent explanation (the fishbowl: inner circle on camera, outer circle off camera, the 48-hour removal window).
- The ground rules applicants agree to. The concept document lists these as still to be written.
- The privacy notice.

## Review
Akumbom tested the whole flow on the preview on their own phone and laptop on 27 Nov 2026, in English and French: creating a gathering, applying, the waitlist, duplicates, wrong links, the form without JavaScript, the team's list and the audit log. Sprint accepted.

Two requests came out of the review, both done in the closing PR:
- On `/common-ground`, the "no gathering scheduled" box stretched to the height of "How it works" and left a big empty space. It now fits its content.
- A "Send this link to myself on WhatsApp" button on the private page. It opens WhatsApp on the number they applied with, with the link typed in.

## Retro
- **Went well:** the whole apply flow landed in two PRs. Seat allocation is one database step with a test for 50 applicants and 10 places. The form works without JavaScript.
- **Didn't go well:** Cloudflare stopped running our deploy command for previews, so the preview database missed a migration. We only noticed because a page failed.
- **What we change:**
  - Migrations now run in the build step, which runs for every branch.
  - No more automated browser tests. Each PR ends with "How to test" steps that Akumbom runs on real devices.

## Carried into Sprint 3
- **Approve the draft texts:** ground rules, filming consent and the privacy notice. They are still marked `-draft` in `app/common-ground/texts.ts`. Applications can't open to the public until they're final.
- **Sending private links from the team area**, one at a time or in bulk. This needs a decision first: links are stored only as a hash, so today sending one means making a new link and the old one stops working.
- From before: publish the Google app and buy the domain before applications open (ADR 0011).

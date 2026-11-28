# Sprint 3: Common Ground, confirm

- Dates: 28 Nov to 4 Dec 2026
- Status: **Built, review paused** (approved 27 Nov 2026; both PRs merged 28 Nov 2026). We switched to the podcast side before finishing the review. It resumes when we return to Common Ground.
- Goal: **two days before a gathering, everyone with a place is asked to confirm. Anyone who can't come frees their place for the next person on the waitlist. The team sends every message from one queue on the FTH phone.**

## Backlog

| # | Item | Notes |
|---|---|---|
| 3.1 | **Message templates** | Editable in English and French with `{name}`, `{number}`, `{date}`, `{venue}`, `{link}` and `{group}`. Starting set: private link, please confirm, a place has opened, you're confirmed. Each edit makes a new version, and each message records the version it used |
| 3.2 | **Send queue** | A phone screen. **Open WhatsApp** opens the chat with the message typed in. The team member taps Send, then marks it Sent, Not on WhatsApp or Skip. Progress is saved, and a message is never shown twice unless queued again |
| 3.3 | **Send private links from the team area** | To one person, to the people ticked, or to everyone, through the queue. People who already have the message waiting are skipped |
| 3.4 | **Confirmations** | Two days before, everyone with a place moves to "please confirm" and their messages are queued. The private page gets **I'm coming** and **I can't come** |
| 3.5 | **Waitlist promotion** | When a place frees up, the next person on the waitlist is offered it for 12 hours. If they don't accept in time, it moves to the next person |
| 3.6 | **Scheduled job** | Runs every hour on Cloudflare (free): starts confirmations, ends expired offers, handles people who didn't answer |
| 3.7 | **Team controls** | Cancel an application, offer a place by hand, see each person's history |
| 3.8 | **WhatsApp group link** | Per gathering, sent in the "you're confirmed" message |

## Acceptance criteria (Akumbom checks these on the preview, then production)
- [ ] The team can edit each message in English and French, and a wrong placeholder is caught.
- [ ] Sending a link to one person, to the ticked people, or to everyone fills the queue, without duplicates.
- [ ] On a phone, the queue opens WhatsApp with the right message and the person's own private link, in their language.
- [ ] Marking Sent, Not on WhatsApp or Skip moves to the next message, and batch progress shows "N of M done".
- [ ] Two days before the gathering, people with a place are asked to confirm, and their messages are in the queue.
- [ ] "I can't come" frees the place, and the next person on the waitlist is offered it with a 12-hour limit.
- [ ] An offer nobody accepts in 12 hours moves on to the next person.
- [ ] With the gathering set to "release", people who never answered lose their place at the deadline. With "hold", the team decides.
- [ ] The team can cancel an application and offer a place by hand, and both are in the audit log.
- [ ] Confirmed people get the gathering's WhatsApp group link.

## Decisions (27 Nov 2026)
- **Private links are also kept encrypted** so the team can resend the same link (ADR 0016). `LINK_KEY` is a Cloudflare secret.
- **No answer to "please confirm"** by the day before at 18:00: each gathering has a setting, release automatically or hold for the team to decide. Default: hold.
- **Waitlist offers last 12 hours**, or until the gathering starts if that is sooner.
- **One fixed test address** (28 Nov 2026): every branch preview is also published at https://test-fth.bamenda.workers.dev, which is registered with Google sign-in once. Only the latest branch is there at a time.
- **How the states are stored** (28 Nov 2026): the application status stays seated, waitlisted or cancelled, so the seat allocation from Sprint 2 keeps working. Confirmation, offers and the reason someone left are extra columns (migration 0005). A place on offer counts as taken, so a new applicant can't take it.
- **Production runs the hourly check on its own.** Previews don't run scheduled jobs, so the gathering page has "Run the hourly check now" for testing.

## Carried in from Sprint 2
- Approve the draft ground rules, filming consent and privacy notice before applications open.
- Publish the Google app and buy the domain before applications open (ADR 0011).

## Review
_(at sprint end)_

## Retro
_(at sprint end)_

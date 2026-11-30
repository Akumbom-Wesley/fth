# Sprint 6: Website content manager

- Dates: 30 Nov to 7 Dec 2026
- Status: **In progress** (approved 30 Nov 2026)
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
- [ ] Editing a home page text and previewing shows the change only to the team, with the preview banner.
- [ ] Publishing puts it live for everyone, in both languages.
- [ ] A text that loses a required {placeholder} is refused with a clear message.
- [ ] An earlier version can be brought back, and "Back to original" restores the shipped wording.
- [ ] Every change is in the audit log.

## Decisions (30 Nov 2026)
- **Team-area words, form labels and error messages for the team stay in code.** The editor covers everything the public sees.
- **Edited texts are stored per key** (`site_texts`), with `NULL` meaning the shipped wording, so new texts added in code appear automatically.
- **An edited text must keep the original's {placeholders}**, so names, dates and links keep filling in.
- **Split:** PR A is texts (6.1 to 6.3); PR B is home choices, contact details and images (6.4 to 6.6).

## Review
_(at sprint end)_

## Retro
_(at sprint end)_

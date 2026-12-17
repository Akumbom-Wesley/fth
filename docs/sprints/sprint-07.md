# Sprint 7: Guest portal

- Dates: 17 Dec 2026 to 3 Jan 2027
- Status: **Closed** (approved 17 Dec 2026, accepted 17 Dec 2026)
- Goal: **every guest has one private page, on their phone, with everything they need before the recording and everything they get after it.**

## Backlog

| # | Item | Notes |
|---|---|---|
| 7.1 | **One private link per guest** | The guest's existing link (`/r/<code>`) becomes their guest page, so links already sent keep working. No account, no password. Sent and resent through the WhatsApp send queue |
| 7.2 | **Before the recording** | Date, time and venue with a Maps link, what to bring, a short brief, and the question guide (shown only when the team ticks it) |
| 7.3 | **"I'll be there"** | The guest confirms with one tap. Their card shows "Confirmed" on the guest board and moves to Scheduled. A new date or time asks them to confirm again |
| 7.4 | **After the recording** | Their YouTube episode, posters, quote cards and the scripture card to download, and a photo gallery (R2, or a Google Drive link for big sets) |
| 7.5 | **Review folded in** | The review form lives on the guest page after the recording, instead of on its own page |
| 7.6 | **Team side** | Fill in the recording details, upload the promo pack and photos, choose what the guest sees and when |

## Acceptance criteria (Akumbom checks these on the test address, then production)
- [x] The team fills in the recording details and sends the guest page from the guest's admin page.
- [x] The guest page shows the date, time, venue, what to bring, the brief and (when ticked) the questions, in the guest's language.
- [x] "I'll be there" marks the guest as confirmed on the board and in their history. Changing the date clears it.
- [x] After the recording the page thanks the guest and shows the review form.
- [x] Posters, cards, photos and the episode link appear for the guest when the team allows it (PR B).
- [x] Every team change is in the audit log.

## Decisions (17 Dec 2026)
- **No "what to wear"** section (Akumbom).
- **One link, reused:** the review link becomes the guest page, so there is one link per guest to send, resend or replace.
- **The recording date moves** from the Pipeline box to the new "Recording and guest page" box, next to the time and venue.
- **The question guide is hidden by default.** The team ticks "Show the question guide to the guest" when it's ready.
- **Split:** PR A (#21, merged 17 Dec 2026) is 7.1 to 7.3 and 7.5; PR B is 7.4 and the uploads in 7.6.
- **From testing PR A** (17 Dec 2026): "I'll be there" moves the card to Booked from any column; a guest with no episode can be deleted from the board; the guest link rows have labels instead of example text.
- **Who sees what, when (PR B):** posters and cards default to "when the episode is published", so nothing leaks before release; photos default to "now". The team can change either per guest.
- **Uploads:** up to 10 images at a time, each up to 8 MB, stored in R2 under `guests/<id>/assets/`. Big photo sets can be a Google Drive link instead.
- **CI moved to Cloudflare** (17 Dec 2026): GitHub Actions stopped starting because the GitHub account's billing was locked after a coupon expired, and making the repository public did not help. The GitHub workflow is turned off. Every Cloudflare build now runs lint, the type check and the tests first; if any fails, nothing is migrated or deployed.

## Review
Akumbom merged PR #21 (guest page, recording details, "I'll be there") and PR #22 (promo pack, photos, the episode on the guest page). Testing added: confirmations move the card to Booked from any column, deleting guests from the board, labels on guest links. Two problems found along the way were fixed: new episodes now attach to the guest already on the board instead of creating a duplicate, and the team area got one layout (Page, PageHeader, Panel), guest tabs (Pipeline, Recording, After the recording, Profile) and submenus. Sprint accepted.

## Retro
- **Went well:** reusing the existing private link meant links already sent kept working. Splitting the guest page into tabs made each page easy to scan.
- **Didn't go well:** the team area had grown six page widths and three box styles, which only showed once pages got busy. GitHub Actions stopped (billing lock), so checks moved into the Cloudflare build.
- **What we change:** new team pages start from the shared Page, PageHeader and Panel. Writing the test steps is also a check: walking through them found the duplicate-guest bug.

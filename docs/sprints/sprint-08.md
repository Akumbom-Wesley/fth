# Sprint 8: Production and dashboard

- Dates: 17 Dec 2026 to 7 Jan 2027
- Status: **In progress** (approved 17 Dec 2026)
- Goal: **the team runs each week's episode from one page, and sees how the show is growing at a glance.**

## Backlog

| # | Item | Notes |
|---|---|---|
| 8.1 | **This week's production** | One page per week: the guest being recorded and the steps Sat checklist, Sun record, Wed edit, Thu clips, Fri release. Each step ticked with who and when. Past weeks kept |
| 8.2 | **Automatic ticks** | Record ticks itself when the guest moves to Recorded; Release when their episode is published (by hand or from YouTube) |
| 8.3 | **Saturday equipment checklist** | An editable list, ticked each Saturday. The Overview shows this week's steps and nudges while the checklist is due |
| 8.4 | **YouTube numbers** | Daily subscriber snapshot and views per episode, from the YouTube Data API |
| 8.5 | **Dashboard** | Subscribers over time against a target, episodes released against a target, views per episode, guest pipeline counts, this week on track or not. Targets editable |

## Acceptance criteria (Akumbom checks these on the test address, then production)
- [ ] This week shows the right Saturday to Friday, with each step on its day and its state (done, due today, late, coming).
- [ ] Ticking and unticking a step or a checklist item records who and when, and shows in the audit log.
- [ ] Moving the week's guest to Recorded ticks Record; publishing their episode ticks Release.
- [ ] The equipment list can be edited; past weeks keep what was ticked.
- [ ] The Overview shows this week's five steps and the checklist nudge on Saturday.
- [ ] Subscribers and views update daily, and the dashboard shows them against the targets (PR B).

## Decisions (17 Dec 2026)
- **A production week runs Saturday to Friday**, so the Saturday checklist and Sunday recording sit with the release they lead to.
- **Weeks are created when first opened** (the Overview opens this week every visit), so no job is needed to start a week.
- **The week's guest is picked by itself** from recording dates, and can be changed by hand.
- **Automatic ticks only look back two weeks**, so editing an old episode never fills in old weeks.
- **Split:** PR A is 8.1 to 8.3; PR B is 8.4 and 8.5 (needs a YouTube Data API key as a Cloudflare secret, `YOUTUBE_API_KEY`).

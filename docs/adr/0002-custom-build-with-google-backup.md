# 0002. Custom build; Google Sheets/Drive kept as backup

- Status: Accepted
- Date: 2026-11-26
- Deciders: Akumbom Wesley

## Context
FTH runs today on Google Drive, the "FTH Guest Tracker" Sheet, `wa.me` links and a weekly Cowork task. The planned features (capped applications with a waitlist, secret-link portals, event-mode polls, check-in, dashboards) don't fit Google Forms/Sheets well, and the brand calls for a clean, custom look.

## Decision
Build a custom application as the source of truth. Keep Google Sheets and Drive as a **backup**: a nightly one-way export to Sheets (keeping the Guest Tracker's columns), with Drive kept for photo originals and guest folders. The tech stack is decided separately.

## Consequences
- Full control over UX, branding, data rules and concurrency.
- Akumbom maintains all of it, so simplicity is a priority.
- The export keeps the existing Cowork task and a paper-ready break-glass option working (ARCHITECTURE §11).

## Alternatives considered
- **Google tools only (Forms + Sheets + Apps Script):** cheapest, but branding is limited and cap/waitlist logic is clunky.
- **Custom front end on a Sheets backend:** keeps the team in Sheets, but Sheets is a poor database for transactions and concurrency.

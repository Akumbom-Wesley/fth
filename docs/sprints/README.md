# Sprints

How we work: [ADR 0013](../adr/0013-scrum-delivery.md). One-week sprints. A sprint is done only when its acceptance criteria pass **on the deployed site**, and the next sprint starts only after that.

## Sprint ritual (short, in the sprint file)
1. **Plan:** goal, backlog items, acceptance criteria.
2. **Build:** feature branch → preview URL → merge to `main` → production.
3. **Review:** walk through the acceptance criteria on the deployed URL (phone + desktop, EN + FR) and tick them.
4. **Retro:** three lines (what went well, what didn't, what we change).

## Definition of Done
See [ADR 0013](../adr/0013-scrum-delivery.md#decision). In short: criteria pass on the deployed preview; CI green; works at 360 px and on desktop in EN/FR; no new accessibility violations; within the performance budget; security considered; docs and ADRs updated.

## Product backlog (by sprint)
Maps to the phases in [ARCHITECTURE §14](../ARCHITECTURE.md#14-phased-roadmap). Order and scope are revisited at each sprint review. **Changed 28 Nov 2026:** the podcast side (S4 to S7) now comes before the rest of Common Ground, at Akumbom's request. Sprint 3 is built and merged; its review resumes when we return to Common Ground.

| Sprint | Goal | Main items |
|---|---|---|
| [S0](sprint-00.md) | **Walking skeleton** (closed 27 Nov 2026): code goes from laptop to a live URL automatically | Repo, scaffold, brand tokens, real logo, CI, Cloudflare deploys and previews, production and preview databases, health check, security headers |
| [S1](sprint-01.md) | **Foundations** (closed 27 Nov 2026) | Carry-overs from S0 (CSP nonce, brand green, automatic migrations), EN/FR i18n + language toggle, site shell (header/footer), design-system reference page, base schema (Person, TeamMember, AuditLog), team Google sign-in with allow-list, Sentry |
| [S2](sprint-02.md) | **Common Ground: apply** (closed 27 Nov 2026) | Gathering setup (admin), application form (no-JS capable) with cap/waitlist/consent, secret links, applicant status page |
| [S3](sprint-03.md) | **Common Ground: confirm** (built; review paused 28 Nov 2026) | Message templates, WhatsApp send queue, confirmation at T−2 days (cron), waitlist promotion, bulk send, sending private links from the team area (one or many) |
| [S4](sprint-04.md) | **Episodes and the public website** (closed 28 Nov 2026) | Episodes from YouTube, home, episodes, episode pages, About, Common Ground page, guest profiles with photos, search, motion, mobile fixes |
| [S5](sprint-05.md) | **Guests, requests and reviews** (closed 30 Nov 2026) | Guest pipeline board, single and bulk guest requests through the send queue, reviews from guests and listeners with approval, reviews on the website |
| [S6](sprint-06.md) | **Website content manager** (closed 17 Dec 2026) | Every text and image on the public site editable in the team area (EN/FR), home page choices, image uploads, version history |
| [S7](sprint-07.md) | **Guest portal** (closed 17 Dec 2026) | One private page per guest: recording details, brief and question guide, "I'll be there", then posters, quote and scripture cards, photos and their review |
| [S8](sprint-08.md) | **Production and dashboard** (approved 17 Dec 2026) | This week's episode and milestones, Saturday equipment checklist, YouTube subscriber tracking, dashboard |
| S9 | **Common Ground: venue** | Offline-tolerant check-in, name tags, Sheets nightly export, backups, break-glass export |
| S10 | **Common Ground: event mode** | Arrival/before-after cards, live polls, moderator view, exit survey, engagement tally |
| S11 | **Common Ground: after** | 48 h removal requests + publishing gate, per-gathering stats. **Common Ground ready → buy domain (ADR 0011) → open applications** |
| S12+ | Payments | See ARCHITECTURE §14 phase 5 |

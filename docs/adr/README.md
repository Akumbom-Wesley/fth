# Architecture Decision Records

Short records of significant decisions: what we decided, why, and what it costs us. They exist so decisions don't get lost or re-argued without new information.

## How to use
- One decision per file: `NNNN-short-title.md`, numbered in order, never renumbered.
- Copy [template.md](template.md) to start a new one.
- Status: `Proposed` → `Accepted` (or `Rejected`). To change an accepted decision, write a new ADR that **supersedes** it and set the old one's status to `Superseded by NNNN`. Don't rewrite history.
- The detailed design lives in [../ARCHITECTURE.md](../ARCHITECTURE.md). ADRs record the *why*.

## Index
| # | Decision | Status |
|---|---|---|
| [0001](0001-record-architecture-decisions.md) | Record architecture decisions | Accepted |
| [0002](0002-custom-build-with-google-backup.md) | Custom build; Google Sheets/Drive kept as backup | Accepted |
| [0003](0003-free-hosting-only.md) | Free hosting tiers only, no paid domain for now | Accepted |
| [0004](0004-whole-team-data-access.md) | Whole core team can access all personal data | Accepted |
| [0005](0005-secret-links-and-team-login.md) | Secret links for guests/applicants, real login for team only | Accepted |
| [0006](0006-english-and-french-at-launch.md) | English and French at launch | Accepted |
| [0007](0007-whatsapp-send-queue.md) | WhatsApp via `wa.me` send queue; Cloud API later; no unofficial automation | Accepted |
| [0008](0008-ui-design-direction.md) | UI design direction: editorial, light-first, people as the visual | Accepted |
| [0009](0009-tailwind-and-shadcn-ui.md) | Tailwind CSS + shadcn/ui for the UI layer | Accepted |
| [0010](0010-cloudflare-react-router-stack.md) | Stack: React Router v8 on Cloudflare Workers, D1, R2 | Accepted |
| [0011](0011-custom-domain-before-launch.md) | Buy a custom domain before real links go out (amends 0003) | Accepted |
| [0012](0012-quality-priorities.md) | Quality priorities: security, speed, reliability, UX, professional UI | Accepted |
| [0013](0013-scrum-delivery.md) | Scrum sprints, each validated on the deployed site | Accepted |
| [0014](0014-team-sign-in.md) | Team sign-in: Google written by hand, database sessions, audit log | Accepted |
| [0015](0015-french-urls-and-translations.md) | French at `/fr` addresses, typed translation files | Accepted |
| [0016](0016-resendable-private-links.md) | Private links also kept encrypted so the team can resend them (amends 0005) | Accepted |

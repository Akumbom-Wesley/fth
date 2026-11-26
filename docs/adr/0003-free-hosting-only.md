# 0003. Free hosting tiers only, no paid domain for now

- Status: Accepted
- Date: 2026-11-26
- Deciders: Akumbom Wesley

## Context
FTH is self-funded and volunteer-run. Common Ground is self-funded for its first 2 to 3 gatherings.

## Decision
Every component must run on a free tier with headroom for about 12 months, on a free subdomain. A custom domain and paid tiers can come later.

## Consequences
- Stack choice is limited by free-tier limits (ARCHITECTURE §13): transactions, scheduled jobs, storage and cold starts.
- Large media (photo originals) stays in Google Drive (ARCHITECTURE §5.7).
- Choose services that can move to paid tiers or a custom domain without a rewrite.

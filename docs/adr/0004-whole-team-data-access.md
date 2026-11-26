# 0004. Whole core team can access all personal data

- Status: Accepted
- Date: 2026-11-26
- Deciders: Akumbom Wesley

## Context
The system holds names, phone numbers, age confirmations and filming consent, mostly of people aged 18 to 25. The team is small (5 people) and roles overlap. Role-based access was considered.

## Decision
All 5 core team members can see and edit all personal data. There are no per-role restrictions.

## Consequences
- Simpler to build and to run.
- Higher exposure, reduced by: personal logins (no shared account), 2-step verification on team Google accounts, an audit log of views/exports/changes, minimal data collection, anonymity enforced in the data model for cards/polls/surveys, and retention limits (ARCHITECTURE §9).
- Reconsider if the team grows or volunteers join.

## Alternatives considered
- **Role-based access** (e.g. editors see only consent and removal requests): safer, but more to build and maintain at this size.
- **Two admins only:** too restrictive for day-to-day work.

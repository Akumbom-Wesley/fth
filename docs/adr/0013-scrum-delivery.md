# 0013. Deliver in Scrum sprints, each validated on the deployed site

- Status: Accepted
- Date: 2026-11-27
- Deciders: Akumbom Wesley

## Context
One engineer, a volunteer team, and a hard event date (Common Ground applications from January 2027). Building in big pieces risks reaching January with nothing usable.

## Decision
- Work in **sprints** with a goal and a short backlog per sprint, tracked in [docs/sprints/](../sprints/README.md).
- Every sprint ends with a **review on the deployed preview or production URL**. The sprint is done only when its acceptance criteria pass there, not just locally. Then a short **retro** note.
- **Don't start the next sprint until the current one is validated.**
- Every change reaches a deployed preview URL through CI/CD from Sprint 0 onwards.
- Branching: short-lived feature branches, each with a preview deployment; merge to `main` deploys to production.
- The **Definition of Done** (applies to every backlog item):
  1. Acceptance criteria met on the deployed preview.
  2. Typecheck, lint and tests pass in CI. New logic has unit tests. Critical flows are checked by hand on real devices using the "How to test" steps in the PR (changed 27 Nov 2026: no automated browser tests).
  3. Works at 360 px width and on desktop, in EN and FR.
  4. No new accessibility violations (automated check plus a keyboard pass).
  5. Within the performance budget (0012).
  6. Security considered: inputs validated server-side, no secrets in code, personal data minimised.
  7. Docs and ADRs updated if a decision was made.

## Consequences
- Progress is always visible on a real URL.
- Some overhead per sprint (planning, review, retro), kept to short notes.
- Sprint length: **1 week** by default, adjustable at a retro.

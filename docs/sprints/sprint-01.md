# Sprint 1: Foundations

- Dates: 27 Nov 2026 (planned to 4 Dec, finished early)
- Status: **Closed** (accepted by Akumbom, 27 Nov 2026)
- Goal: **the site works in English and French, has a proper header and footer, and the team can sign in to a private admin area with their Google accounts. Every sign-in is recorded.**

## Backlog

| # | Item | Owner | Status |
|---|---|---|---|
| 1.1 | **Brand green:** set the final green in the design tokens (carried over from S0) | Akumbom decides, Claude applies | Done (PR #4): logo green #0D4528 |
| 1.2 | **Stricter security policy:** scripts allowed only with a per-request nonce, no more `'unsafe-inline'` (carried over) | Claude | Done (PR #4) |
| 1.3 | **Automatic database updates on deploy:** migrations run before each production deploy and each preview deploy (carried over) | Claude, Akumbom updated build settings | Done (PR #4, made safe in PR #6) |
| 1.4 | **English and French:** all page text in translation files; English at `/`, French at `/fr/...`; `<html lang>` set correctly; a check in CI that every English text has a French version | Claude | Done (PR #4) |
| 1.5 | **Language switch** in the header that keeps you on the same page | Claude | Done (PR #4) |
| 1.6 | **Site header and footer:** logo top left, language switch, footer with YouTube, email and WhatsApp contact; works one-handed on a 360px phone | Claude | Done (PR #4) |
| 1.7 | **Database layer:** Drizzle ORM with the first real tables: `team_members`, `sessions`, `people`, `audit_log` | Claude | Done (PR #5): hand-written SQL migrations, Drizzle types, checked against each other in tests |
| 1.8 | **Team sign-in with Google:** `/admin` is private; only emails on the team list can get in; secure session cookie; sign out; works on production and local, and on a preview once its address is added to Google | Claude, Akumbom created the Google client | Done (PR #5) |
| 1.9 | **Audit log:** every sign-in, failed sign-in and sign-out is recorded with time and team member | Claude | Done (PR #5, clearer labels in PR #7) |
| 1.10 | **Design system page** at `/admin/design` (team only): colours, type, buttons, form fields, so every later screen uses the same parts | Claude | Done (PR #5) |
| 1.11 | **Adding team members:** a command to add or remove a team email, so emails never sit in the code | Claude | Done (PR #5): `pnpm team:add`, `team:list`, `team:remove` |

Not in this sprint: error tracking with Sentry (Cloudflare's built-in logs cover us until real users arrive in S2), the home page design, and any Common Ground screens.

## Acceptance criteria (checked on the deployed site, 27 Nov 2026)
- [x] The placeholder page, header and footer read correctly in English at `/` and in French at `/fr`.
- [x] The language switch moves between the two versions of the same page, and the choice is visible in the address.
- [x] Every page has the right `lang` attribute, and CI fails if a French text is missing.
- [x] `/admin` sends you to Google sign-in, and a team email gets in (Akumbom on production). The "not on the team list" path is covered by tests; a live check with a non-team account is still worth doing once.
- [x] Signing out ends the session. The session cookie is `Secure`, `HttpOnly`, `SameSite=Lax`.
- [x] Sign-ins, refused sign-ins and sign-outs appear in the audit log.
- [x] `/admin/design` shows the brand colours, type and components, and is only visible to the team.
- [x] The security headers no longer contain `'unsafe-inline'` for scripts, and the page still works.
- [x] A new migration is applied automatically by a deploy, with no manual step.
- [x] Public pages stay under the 200 KB first-load budget (about 175 KB at most; admin code only loads in the admin area).
- [x] Header, footer and admin pages look right at 360px and on desktop.

## Decisions recorded
- [0014](../adr/0014-team-sign-in.md): team sign-in, written by hand (Arctic turned out to be unsupported).
- [0015](../adr/0015-french-urls-and-translations.md): French at `/fr/...` addresses.

## Added during the sprint
- Buttons and inputs are 44px tall by default (ADR 0008 tap targets).
- **Deploy guard (PR #6):** one deploy script decides from the branch name. Only `main` can migrate the production database or deploy production. Other branches get a preview and the preview database. An unknown branch is refused.
- Sign-in secret set up for production, for all previews (Cloudflare's shared preview settings) and for local development (`.dev.vars`, git-ignored).
- The five team members are on the team list in production and preview, and are test users of the Google app.

## Incident: PR branches deployed to production (27 Nov 2026)
- **What happened:** Cloudflare runs the same deploy command for every branch, and this account's settings had no separate preview command. Once the command became `pnpm run deploy:production`, the builds for PR #4 and PR #5 migrated the production database and went live before they were merged.
- **Impact:** none on users or data. Both PRs were tested and later merged unchanged; the migration only added tables; the admin area was locked behind sign-in.
- **Fix:** PR #6, the deploy guard. Verified with tests, dry runs, a real preview deploy, and Cloudflare's own build of PR #6, which left production untouched.
- **Lesson:** a deploy step that can reach production must check where it is running and refuse when unsure.

## Review
All acceptance criteria were checked on https://fth.bamenda.workers.dev on 27 Nov 2026. Akumbom signed in on production, and the sign-in is in the audit log. Sprint accepted.

## Retro
- **Went well:** English and French, sign-in and the audit log all landed in one day with good test coverage. The guard against deploying branches to production was found and fixed the same day.
- **Didn't go well:**
  - A secret was shared in chat twice.
  - I pushed to a PR after it had been merged, which stranded two commits.
  - My production deploy command reached production from branches.
  - Arctic, the planned sign-in library, turned out to be unsupported.
- **What we change:**
  - Secrets only go in through terminal commands, never chat.
  - Once a PR is handed over, follow-ups go in a new PR.
  - Anything that can reach production must check where it is running.
  - Check a dependency's support status before planning around it.

## Carried into Sprint 2
- A live "not on the team list" check with a non-team Google account.
- Each new preview address must be added to the Google client for sign-in to work there. If this gets tedious, set up one fixed testing address.
- Publish the Google app once the domain and a privacy policy exist (needed before applications open anyway).

# Sprint 1: Foundations

- Dates: 27 Nov to 4 Dec 2026
- Status: **In progress** (plan approved 27 Nov 2026)
- Goal: **the site works in English and French, has a proper header and footer, and the team can sign in to a private admin area with their Google accounts. Every sign-in is recorded.**

## Backlog

| # | Item | Owner | Status |
|---|---|---|---|
| 1.1 | **Brand green:** set the final green in the design tokens (carried over from S0) | Akumbom decides, Claude applies | Done in PR A: logo green #0D4528 |
| 1.2 | **Stricter security policy:** scripts allowed only with a per-request nonce, no more `'unsafe-inline'` (carried over) | Claude | Done in PR A |
| 1.3 | **Automatic database updates on deploy:** migrations run before each production deploy and each preview deploy (carried over) | Claude, Akumbom updates build settings | Built in PR A; waiting on build settings |
| 1.4 | **English and French:** all page text in translation files; English at `/`, French at `/fr/...`; `<html lang>` set correctly; a check in CI that every English text has a French version | Claude | Done in PR A |
| 1.5 | **Language switch** in the header that keeps you on the same page | Claude | Done in PR A |
| 1.6 | **Site header and footer:** logo top left, language switch, footer with YouTube, email and WhatsApp contact; works one-handed on a 360px phone | Claude | Done in PR A |
| 1.7 | **Database layer:** Drizzle ORM with the first real tables: `team_members`, `sessions`, `people`, `audit_log` | Claude | Done in PR B (hand-written SQL migrations + Drizzle types, checked against each other in tests) |
| 1.8 | **Team sign-in with Google:** `/admin` is private; only emails on the team list can get in; secure session cookie; sign out; works on production and local, and on a preview once its address is added to Google | Claude, Akumbom creates the Google client | Built in PR B; needs the client secret and team emails |
| 1.9 | **Audit log:** every sign-in, failed sign-in and sign-out is recorded with time and team member | Claude | Done in PR B |
| 1.10 | **Design system page** at `/admin/design` (team only): colours, type, buttons, form fields, so every later screen uses the same parts | Claude | Done in PR B |
| 1.11 | **Adding team members:** a command to add or remove a team email (`pnpm team:add`), so emails never sit in the code | Claude | Done in PR B (`pnpm team:add`, `team:list`, `team:remove`) |

Not in this sprint: error tracking with Sentry (Cloudflare's built-in logs cover us until real users arrive in S2), the home page design, and any Common Ground screens.

## Acceptance criteria (checked on the deployed site)
- [ ] The placeholder page, header and footer read correctly in English at `/` and in French at `/fr`.
- [ ] The language switch moves between the two versions of the same page, and the choice is visible in the address.
- [ ] Every page has the right `lang` attribute, and CI fails if a French text is missing.
- [ ] `/admin` sends you to Google sign-in. A team email gets in; any other Google account sees a clear "not on the team list" message.
- [ ] Signing out ends the session. The session cookie is `Secure`, `HttpOnly`, `SameSite=Lax`.
- [ ] Sign-ins, refused sign-ins and sign-outs appear in the audit log.
- [ ] `/admin/design` shows the brand colours, type and components, and is only visible to the team.
- [ ] The security headers no longer contain `'unsafe-inline'` for scripts, and the page still works.
- [ ] A new migration is applied automatically by a deploy, with no manual step.
- [ ] Public pages stay under the 200 KB first-load budget.
- [ ] Header, footer and admin pages look right at 360px and on desktop.

## What Akumbom needs to do
1. **Decide the brand green** (question below).
2. **Create the Google sign-in client** in Google Cloud Console. I'll give step-by-step instructions once the plan is approved. Ideally do this under furtherthanhere29@gmail.com.
3. **Send the team's Google email addresses** (the ones they'll sign in with). I add them with the command, so they never go into the code.
4. **Update two Cloudflare build settings** so migrations run on deploy. I'll give the exact text.

## Decisions recorded
- [0014](../adr/0014-team-sign-in.md): team sign-in, written by hand (Arctic turned out to be unsupported).
- [0015](../adr/0015-french-urls-and-translations.md): French at `/fr/...` addresses.

## Added during the sprint
- Buttons and inputs are 44px tall by default (ADR 0008 tap targets).
- Later: publish the Google sign-in app once we have the domain and a privacy policy (it stays in Testing mode until then).

## Review
_(at sprint end)_

## Retro
_(at sprint end)_

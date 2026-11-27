# Sprint 0: Walking skeleton

- Dates: 27 Nov 2026 (planned to 4 Dec, finished early)
- Status: **Closed** (accepted by Akumbom, 27 Nov 2026)
- Goal: **a change pushed to GitHub shows up on a live Cloudflare URL automatically, with CI checks, preview URLs per branch, and the database connected.**

## Backlog

| # | Item | Owner | Status |
|---|---|---|---|
| 0.1 | Scaffold React Router v8 + Cloudflare Workers app (pnpm, TypeScript) | Claude | Done |
| 0.2 | Tailwind v4 + shadcn/ui (Radix) themed with FTH tokens; Poppins self-hosted (Latin + Latin Ext only) | Claude | Done |
| 0.3 | Security headers on every response, with tests | Claude | Done |
| 0.4 | `/healthz` endpoint | Claude | Done |
| 0.5 | Branded placeholder home page + 404/error page | Claude | Done |
| 0.6 | Biome lint/format, Vitest, `pnpm check` | Claude | Done |
| 0.7 | GitHub Actions CI (lint, typecheck, test, build) | Claude | Done (green on GitHub) |
| 0.8 | Local git repo + first commit | Claude | Done |
| 0.9 | Create private GitHub repo and push (`Akumbom-Wesley/fth`, personal for now; move to an FTH org later) | Akumbom + Claude | Done |
| 0.10 | Create Cloudflare account; connect repo with Workers Builds (production on `main`, previews on branches) | Akumbom | Done |
| 0.11 | Create D1 database `fth-db`, add binding + first migration, `/healthz` checks DB | Claude | Done (PR #1) |
| 0.13 | Separate preview database `fth-db-preview`: branch previews never touch production data (Wrangler `previews` block) | Claude | Done (PR #1) |
| 0.14 | Real FTH logo in the header, error page and all icons; round favicon; plain copy; no em dashes | Claude | Done (PR #1, PR #2) |
| 0.12 | Ruleset on `main`: CI must pass, no force-push or deletion (so changes go through branches and PRs) | Claude | Done |

## Acceptance criteria (check on the deployed URL)
- [x] `https://fth.bamenda.workers.dev/` shows the placeholder page with the real FTH logo top left, Poppins, and brand green. Favicon is the FTH logo.
- [x] `/healthz` returns `{"status":"ok", "db":"ok", ...}`.
- [x] Response headers include CSP, HSTS, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`.
- [x] A pushed branch gets its own preview URL; merging to `main` updates production.
- [x] CI runs on every push/PR and blocks merging when it fails.
- [x] Page looks right at 360 px wide and on desktop.
- [x] An unknown URL shows the branded 404 page.

## Notes
- **Performance baseline** (placeholder page, gzipped): about 129 KB JS (mostly React and the router) + 5 KB CSS + about 24 KB fonts, so about 160 KB, inside the 200 KB budget (ADR 0012) but with little headroom. To watch in S1: lazy-load icons, and keep static public pages light.
- Previews use `fth-db-preview`. Migrations must be applied to **both** databases before merging: `pnpm db:migrate:all`.
- CSP currently allows inline scripts (needed for React Router hydration). S1 replaces this with a per-request nonce.

## Review
All acceptance criteria were checked on the live site on 27 Nov 2026.
- Production: https://fth.bamenda.workers.dev. `/healthz` returns `db: ok`, all security headers are present, and unknown pages return the branded 404.
- Previews: each branch gets its own URL, for example https://s0-smaller-logo-fth.bamenda.workers.dev, running on the separate preview database.
- CI and the Cloudflare build both run on every pull request, and `main` only accepts commits that pass CI.
- Akumbom reviewed the page on the deployed site and accepted the sprint.

## Retro
- **Went well:** the whole path from laptop to live site works, and previews got their own database before any real data exists.
- **Didn't go well:** I used a made-up text logo instead of the real one, and wrote em dashes and wordy copy. Two build failures (a Markdown lint rule and Cloudflare's new preview rules) cost time.
- **What we change:** only use real brand assets from the team; no em dashes; plain language; run `pnpm check` before every push; never merge pull requests (Akumbom merges on GitHub).

## Carried into Sprint 1
- Replace `'unsafe-inline'` scripts in the CSP with a per-request nonce.
- Decide the brand green: the logo file measures about #0D4528, the brand notes say #1B5E3A.
- Run database migrations automatically as part of deploys, instead of by hand.
- Later: move the repo to an FTH GitHub organisation.

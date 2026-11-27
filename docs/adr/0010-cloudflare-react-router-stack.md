# 0010. Tech stack: React Router (v8) on Cloudflare Workers with D1 and R2

- Status: Accepted
- Date: 2026-11-27
- Deciders: Akumbom Wesley

## Context
Requirements come from ARCHITECTURE §13 and ADRs 0002, 0003, 0009 (React) and 0012 (quality priorities). In short:
- free, with commercial use allowed (FTH will have sponsors and tickets)
- no database that pauses when idle
- atomic seat allocation
- scheduled jobs
- forms that work without JavaScript
- fast server-rendered pages for phones on mobile data
- low operational load for one engineer

Options compared:
- **A:** React Router (v7, now v8) on Cloudflare
- **B:** Next.js on Vercel with Supabase or Neon
- **C:** Next.js on Cloudflare
- **A VPS offered by a friend**

## Decision
| Layer | Choice |
|---|---|
| Framework | **React Router v8** (framework mode, SSR; v7 was current when first discussed), TypeScript |
| Runtime and hosting | **Cloudflare Workers** (static assets served by Workers) |
| Database | **Cloudflare D1** (SQLite) with **Drizzle ORM** and versioned SQL migrations |
| Object storage | **Cloudflare R2** for image derivatives. Originals stay in Google Drive. |
| Scheduled jobs | Cloudflare **Cron Triggers** |
| UI | Tailwind CSS + shadcn/ui (0009) |
| Validation and forms | Zod + Conform (progressive enhancement) |
| i18n | Typed translation files, French at `/fr` (see [0015](0015-french-urls-and-translations.md); Paraglide deferred) |
| Team auth | Google sign-in with a team email allow-list (Better Auth or a small Arctic-based implementation, decided in Sprint 1) |
| Google APIs | Direct REST calls with a service-account JWT (no `googleapis` SDK, which is too heavy for Workers) |
| Errors | Sentry free tier |
| Tests | Vitest (unit/integration). End-to-end checks are done by hand on real devices (changed 27 Nov 2026, see ADR 0013) |
| Code and CI/CD | GitHub (private repo), GitHub Actions for checks, Cloudflare Workers Builds for deploys and preview URLs |
| Package manager | pnpm |

## Consequences
- Zero server administration, a free tier that allows commercial use, no cold-start database, and pages served from Cloudflare's edge.
- D1 runs writes one at a time per database, so a single conditional `INSERT` gives atomic first-come-first-served seat allocation.
- The Workers runtime isn't full Node.js. Libraries must be Workers-compatible (`nodejs_compat` flag on), and heavy Node-only libraries are out.
- SQLite instead of Postgres, which is fine at FTH's scale. Drizzle keeps a later migration possible.
- Free-tier limits must be checked against Cloudflare's current documentation whenever usage grows.

## Alternatives considered
- **Next.js on Vercel + Supabase/Neon:** Vercel's free plan is for non-commercial use only, Supabase's free tier pauses when idle, and Vercel's free scheduled jobs run only daily.
- **Next.js on Cloudflare (OpenNext):** works, but through an adapter with rough edges.
- **A friend's VPS:** full flexibility, but Akumbom would become the server administrator, personal data would sit on a machine someone else controls, and it depends on goodwill. It still needs a domain. It's acceptable only for low-stakes jobs (testing, an extra copy of backups).

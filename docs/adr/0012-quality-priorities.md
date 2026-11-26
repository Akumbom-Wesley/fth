# 0012. Quality priorities

- Status: Accepted
- Date: 2026-11-27
- Deciders: Akumbom Wesley

## Context
Trade-offs come up constantly. A shared ranking of what matters makes them quick and consistent.

## Decision
The platform puts these five qualities first, in this order of tie-breaking:

1. **Security.** Personal data of young people, secret links, filming consent. In practice: least data collected, hashed tokens, team allow-list, strict security headers (CSP, HSTS, `Referrer-Policy`, `X-Content-Type-Options`, frame denial), server-side validation of every input, rate limiting on public endpoints, dependency updates, an audit log, and secrets only in Cloudflare secrets (never in the repo).
2. **Speed.** Public pages ≤ 200 KB on first load and usable within 3 s on Slow 4G (ARCHITECTURE §12). Server-rendered pages, minimal client JS, self-hosted subset fonts, responsive images. Performance budgets are checked in CI.
3. **Reliability.** Automated tests on critical flows (apply → seat/waitlist → confirm → check-in), migrations under version control, preview deployments before production, backups (D1 Time Travel + nightly Sheets export + weekly dump), error tracking, a health endpoint, and the event-day fallback (ARCHITECTURE §11).
4. **User-friendliness.** Mobile-first, EN/FR, plain language, forms that work without JS, clear status and error messages, WCAG 2.1 AA.
5. **A very professional UI.** Following [0008](0008-ui-design-direction.md): consistent tokens, editorial typography, no default-looking components.

## Consequences
- Some features will be slower to ship because each one must meet the bar (see the Definition of Done in [0013](0013-scrum-delivery.md)).
- When two qualities conflict, the higher one wins unless an ADR says otherwise.

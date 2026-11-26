# 0011. Buy a custom domain before any real links go out

- Status: Accepted (amends 0003)
- Date: 2026-11-27
- Deciders: Akumbom Wesley

## Context
[0003](0003-free-hosting-only.md) said "no paid domain for now". Cloudflare provides only free subdomains (`*.workers.dev`), not custom domains. Every secret link and WhatsApp message carries the domain, so changing it later leaves old links pointing at the old address. Free platform subdomains also look less trustworthy and are sometimes treated with suspicion by filters because they're abused for phishing.

## Decision
- Build and test on the free `*.workers.dev` subdomain.
- **Buy one domain (about $10–12/year, Cloudflare Registrar at cost) before applications open or any real secret link is sent.** Target: before the Common Ground application sprint goes live (January 2027).
- Hosting stays on free tiers. The domain is the only planned cost.

## Consequences
- Professional, stable links from the first real message.
- A small recurring cost. Someone must own the registrar account and its renewal (with auto-renew on).
- The `workers.dev` address keeps redirecting to the custom domain.
- To do: choose the name (e.g. `furtherthanhere.com` / `.org`; check availability).

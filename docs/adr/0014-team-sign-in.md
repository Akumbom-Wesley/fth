# 0014. Team sign-in: Google, written by hand, with database sessions

- Status: Accepted
- Date: 2026-11-27
- Deciders: Akumbom Wesley

## Context
[0005](0005-secret-links-and-team-login.md) decided that only the team gets real logins, through Google, limited to a team list. Security is the top priority ([0012](0012-quality-priorities.md)). The options were a full framework (Better Auth) or a small library (Arctic) plus our own session code. When we came to install it, Arctic was marked "no longer supported" on npm.

## Decision
- **Google sign-in written by hand** in `app/auth/google.ts`: the authorization code flow with PKCE and a `state` check. We ask only for `openid email profile`. We check the ID token's issuer, audience, expiry and `email_verified`. Its signature isn't checked, because it comes straight from Google's token endpoint over TLS, which OpenID Connect allows. No sign-in library at all.
- **Allow-list in the database:** `team_members`, managed with `pnpm team:add`, `pnpm team:list` and `pnpm team:remove`. Emails never sit in the code. Removing someone deactivates them and ends their sessions.
- **Sessions in D1:**
  - A random 256-bit token goes in a `__Host-fth_session` cookie: `Secure`, `HttpOnly`, `SameSite=Lax`, 7 days.
  - The database stores only the token's SHA-256 hash.
  - Inactive members are refused even with a valid session.
- **Every `/admin` route is guarded by middleware** that runs before any loader or action. `/admin` and `/auth` responses are `no-store` and `noindex`.
- **Audit log:** sign-in, refused sign-in (with the attempted email), failed sign-in, sign-out, and team member added or removed.
- **Google app status: "Testing",** with the team as test users. Publishing needs a home page, a privacy policy and a verified domain, which come with the custom domain ([0011](0011-custom-domain-before-launch.md)).
- The client ID is public config in `wrangler.jsonc`. The client secret is a Cloudflare secret (`GOOGLE_CLIENT_SECRET`) and is never in the repo or chat.

## Consequences
- About 150 lines of our own code to own, all covered by unit tests (bad issuer, bad audience, expired token, unverified email, Google refusing the code, open-redirect attempts).
- No third-party sign-in dependency to watch for security updates.
- Google only accepts callback addresses listed in the client, so sign-in works on production, locally, and on previews whose address has been added (currently `s1-admin`).
- Team members may see Google's "unverified app" notice until the app is published.

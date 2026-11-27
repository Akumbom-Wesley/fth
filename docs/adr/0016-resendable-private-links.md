# 0016. Private links are also kept locked, so the team can resend them

- Status: Accepted
- Date: 2026-11-27
- Deciders: Akumbom Wesley
- Amends: [0005](0005-secret-links-and-team-login.md)

## Context
ADR 0005 stores only a hash of each private link. That keeps links safe if the database leaks, but nobody, not even the team, can look a link up again. Sprint 3 adds sending private links from the team area, one at a time or in bulk. With hashes only, every send would have to make a new link and kill the old one, so a bulk send would break every link people had already saved.

## Decision
- Links are still checked by their **hash**. Nothing about opening a link changes.
- Each new link is **also stored encrypted** (AES-GCM) in `access_links.token_sealed`, with a 32-byte key called `LINK_KEY`.
- `LINK_KEY` is a **Cloudflare secret**: one for production, one shared by all previews, and a local one in `.dev.vars`. It is never in the repo or the database.
- A link is unlocked only at the moment a team member opens WhatsApp from the send queue. Queued messages keep `{link}` as a placeholder, so the database never holds a readable link.
- Links made before this change, or without a key, can't be resent. The queue offers to make a new one instead, which stops the old one working.
- **Replace link** stays available for when a link was shared with someone it shouldn't have been.

## Consequences
- The team can resend the same link as often as needed, and saved links keep working.
- A copy of the database alone still reveals no working links. Someone would need the database and the Cloudflare secret.
- If `LINK_KEY` is lost or changed, existing links still open (the hash still works) but can no longer be resent. New links use the new key.
- Production needs the secret set once: `pnpm wrangler secret put LINK_KEY`.

## Alternatives considered
- **Hash only (ADR 0005 as it was):** most private, but bulk sending would break everyone's saved links.
- **Store links in plain text:** simplest, but a leaked database would expose every working link.

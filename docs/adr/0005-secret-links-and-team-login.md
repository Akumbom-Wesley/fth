# 0005. Secret links for guests and applicants; real login for team only

- Status: Accepted, amended by [0016](0016-resendable-private-links.md) (links are also kept encrypted so they can be resent)
- Date: 2026-11-26
- Deciders: Akumbom Wesley

## Context
Guests need their private portal and applicants need to check status, confirm and request clip removal. They arrive from WhatsApp on phones, often on mobile data. Passwords and email logins create friction, and SMS codes cost money and fail on poor networks.

## Decision
- Guests and applicants use **unguessable secret links** (≥128-bit random token, stored hashed, scoped to one record, revocable, with expiry for applicant links), sent on WhatsApp.
- The team signs in with Google, restricted to an allow-list of team emails.
- Event mode uses a per-gathering code plus an anonymous device token.

## Consequences
- No accounts or passwords for the public, so the WhatsApp tap-to-open flow just works.
- Anyone a link is forwarded to gets access. This is acceptable for the low-harm actions behind links, and the team can revoke and re-issue links.
- Details in ARCHITECTURE §8.

## Alternatives considered
- **Phone OTP for everyone:** SMS cost and unreliable delivery.
- **Email/Google login for everyone:** much of the audience uses WhatsApp more than email.

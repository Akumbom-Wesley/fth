# 0007. WhatsApp via a `wa.me` send queue; Cloud API later; no unofficial automation

- Status: Accepted
- Date: 2026-11-27
- Deciders: Akumbom Wesley

## Context
FTH sends guest requests (often to several people at once), Common Ground confirmations, waitlist offers and link re-sends on WhatsApp. The wish was to enter name and phone pairs and have the messages go out automatically. WhatsApp doesn't allow an outside app to press Send. The official automated route (Business Cloud API) charges per marketing message and needs Meta verification. Unofficial automation (tools that drive WhatsApp Web or a phone) is free but breaks WhatsApp's terms of service.

## Decision
- **Now:** the app builds a personalised `wa.me` link per recipient and puts them in a **send queue**. A team member taps Send for each message (about 5 s each), then marks it Sent / Not on WhatsApp / Skip. Bulk guest requests come from pasted name and phone pairs (ARCHITECTURE §5.8, §7).
- **Later, if worth paying for:** add the WhatsApp Business Cloud API as a second channel ("Send automatically"). The data model already supports it.
- **Never:** unofficial automation tools. They risk a ban on FTH's main number.

## Consequences
- Free, personal, and sent from a real person's WhatsApp, which suits cold guest requests.
- Not fully automatic: one tap per message.
- "Not on WhatsApp" is detected only when the chat opens (or by API failure, after the upgrade).

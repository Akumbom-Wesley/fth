# FTH Digital Platform: Architecture Plan

Status: draft v0.1 · 27 Nov 2026 · Owner: Akumbom Wesley

This plan covers the system for both arms of Further Than Here: the podcast and FTH Common Ground. Decisions and their reasoning are recorded as ADRs in [adr/](adr/README.md). It does not choose a tech stack. Section 13 lists the requirements a stack must meet, for the stack discussion.

Sources: [Further_Than_Here_Podcast_Plan1.pdf](Further_Than_Here_Podcast_Plan1.pdf), [FTH Common Ground Concept.pdf](FTH%20Common%20Ground%20Concept.pdf), and the digital-build overview (26 Nov 2026).

---

## 1. Decisions so far

| Topic | Decision |
|---|---|
| Build approach | Fully custom. The current Google Sheets/Drive/Forms setup stays as a **backup** (see §11). |
| Tech stack | Not decided yet; it gets its own discussion. |
| Hosting budget | Free tiers only. No paid domain for now. |
| Timeline | Common Ground applications open January 2027 or later. |
| Data access | All 5 core team members can see all personal data. |
| Sign-in | Guests and applicants use **secret links**. Only the team has real accounts. |
| Languages | **English and French at launch** on all public screens and outbound messages. |

## 2. Constraints that shape the design

1. **Mobile-first, low bandwidth.** Most users open links from WhatsApp on mobile data, often on mid-range Android phones and patchy 3G/4G. Every public page has to load and work on a slow connection.
2. **WhatsApp is the main channel**, ahead of email or SMS. People get links there and expect replies there.
3. **One engineer, volunteer team.** Akumbom builds and maintains the system alone. Fewer moving parts, managed services and boring technology all count as features.
4. **Zero running cost** for now. Each component has to fit a free tier with headroom for about 12 months of growth (see §13).
5. **Personal data of young people** (names, phones, ages, filming consent, sometimes painful personal disclosures). This needs care even with the whole team having access (see §9).

## 3. System overview

The platform is one application with five surfaces, all sharing a single data store and permission model.

```mermaid
flowchart LR
  subgraph Public["Public (no login)"]
    P1[Website: home, episodes,<br/>public galleries, testimonials]
    P2[Common Ground<br/>application form]
  end
  subgraph Link["Secret-link pages"]
    L1[Guest portal<br/>assets, gallery, feedback]
    L2[Applicant page<br/>status, confirm, removal request]
  end
  subgraph Live["Event mode (phones at venue)"]
    E1[Arrival / before-after cards]
    E2[Live polls]
    E3[Exit survey]
  end
  subgraph Team["Team admin (login)"]
    A1[Guest pipeline & production]
    A2[Gatherings: applications,<br/>waitlist, check-in, tally]
    A3[Dashboard]
  end
  Core[(App data store<br/>+ media storage)]
  Public --> Core
  Link --> Core
  Live --> Core
  Team --> Core
  Core -- nightly export --> Sheets[(Google Sheets backup)]
  YT[YouTube Data API] --> Core
  Drive[Google Drive<br/>photo originals] <--> Core
  Core -. wa.me links .-> WA[WhatsApp]
```

| Surface | Who | Auth |
|---|---|---|
| Public site | Anyone | None |
| Application form | Prospective Common Ground participants | None (rate-limited, bot-protected) |
| Guest portal | Each podcast guest | Secret link scoped to that guest |
| Applicant page | Each Common Ground applicant | Secret link scoped to that application |
| Event mode | Attendees at the venue | Per-gathering event code, then an anonymous device token |
| Team admin | Core team | Real login (Google sign-in recommended: free, and the team already uses Google) |

## 4. Domain model

Entity names are conceptual and storage-agnostic. `*` marks personal data.

### Shared
- **TeamMember**: name, email (login), role label (for display only, since access is equal), active flag.
- **Person**: one record per real human across both arms. Holds name\*, phone\* (normalised to E.164, `+2376…`), email\* (optional), preferred language (`en`/`fr`), created_at. Guests, applicants and attendees all link to a Person. Matching on phone number lets us compute return rate and spot past guests attending Common Ground.
- **AccessLink**: secret-link token (see §8). Fields: hashed token, scope (`guest:<id>` / `application:<id>`), created_by, expires_at, revoked_at, last_used_at.
- **AuditLog**: who (team member or link) did what to which record, and when.
- **MessageTemplate**: key, purpose (`guest_request_single`, `guest_request_batch`, `cg_confirmation`, …), body_en, body_fr with placeholders (`{name}`, `{date}`, `{link}`, …), version, and an optional provider template ID for the Cloud API later (§7).
- **OutboundMessage**: one message to one Person. Fields: template + version, language, rendered text, channel (`wa_link` now, `wa_cloud_api` later), status (`queued → opened → sent` / `skipped` / `not_on_whatsapp` / `failed`), batch ID (if sent in bulk), sent_by, timestamps, provider message ID (Cloud API only). Replaces a plain message log. Ties in with §7.

### Podcast
- **Guest**: Person, role/title, organisation, field, short bio (en/fr), photo, status (see §6.1), Drive folder URL.
- **GuestRequest**: guest, type (`single` with proposed date / `batch` without), topic, proposed_date, outbound message, batch ID, response, notes.
- **RequestBatch**: one bulk send (§5.8). Fields: template, created_by, created_at, count, and progress (sent / skipped / not on WhatsApp).
- **Episode**: number (EP01…), guest, recording_date, release_date, YouTube video ID, title, description, tags, status (`planned → recorded → edited → clips_posted → released`), public slug.
- **Asset**: episode, kind (`brief`, `question_guide`, `announcement_poster`, `quote_poster`, `scripture_card`, `youtube_copy`, `caption`), file/text, visible_to_guest flag.
- **Photo**: episode or gathering, storage key, Drive original ID, `public` flag (best shots), sort order, credit.
- **GuestFeedback**: episode, ratings, free text, testimonial text, testimonial consent (`none` / `name_only` / `name_and_photo`), approved_by, approved_at.
- **ProductionWeek**: week starting date, episode, checklist items (Saturday equipment check: mics, USB, stands, lights, 30 GB free per phone), milestone ticks (Sun record, Wed edit, Thu clips, Fri release).

### Common Ground
- **Gathering**: number, date/time, venue, topic (en/fr), prompt questions (en/fr), capacity (cap), application open/close times, confirmation deadline (default: event − 2 days), status (`draft → open → full → confirming → live → closed`), removal-window end (default: event end + 48 h).
- **Application**: gathering, Person, age confirmation (see §9.3), how they heard about it, filming consent (`yes_inner_circle` / `no`), consent text version, ground-rules acceptance, state (§6.2), position (seat number or waitlist rank), timestamps for every transition.
- **CheckIn**: application, checked_in_at, checked_in_by, name-tag number, on-site filming consent (for people who step into the inner circle on the night).
- **ArrivalCard / BeforeAfterCard**: gathering, anonymous card code, phase (`arrival` / `before` / `after`), text, language. Never linked to a Person (see §9.4).
- **Poll / PollResponse**: gathering, question (en/fr), options, phase (`pre_event` in WhatsApp, or `live`), open/closed. Responses keyed by anonymous device token, one per device.
- **ExitSurvey**: gathering, anonymous token, honesty rating, "view changed or challenged" rating, will-return, free text.
- **EngagementTally**: gathering, recorded_by, events (`spoke` with name-tag number, `notable_moment` with a short note), timestamped. Distinct speakers are counted by name-tag number, never by name.
- **RemovalRequest**: gathering, Person/application, description of the clip or moment, submitted_at (must fall inside the window), status (`open / done / rejected`), handled_by.
- **Ticket / Payment** (phase 5): application, amount, provider, provider reference, status.

## 5. Key flows

### 5.1 Common Ground application with cap and waitlist
1. The team creates a Gathering (topic, date, cap, open/close times) and publishes it.
2. An applicant opens the form from a WhatsApp/Instagram link. It's one short page in EN/FR: name, WhatsApp number, 18+ confirmation, filming consent with a plain-language explanation of the fishbowl, ground rules, and an optional "how did you hear".
3. On submit, the server places the application inside a **single atomic transaction**:
   - if confirmed + pending seats < cap → `seated`
   - otherwise → `waitlisted` with the next rank
   - if the same phone number has already applied to this gathering, return the existing application instead of creating a duplicate
4. The thank-you page shows the result and the applicant's **personal secret link**. Bookmarking it is enough. The team can also re-send it from admin.
5. Seated applicants get the closed WhatsApp group link. This is a manual step in v1; see §7.

> First come, first served is only fair with server-side allocation. The cap can't be enforced in the browser, and two people submitting in the same second mustn't both get the last seat.

### 5.2 Confirmation and waitlist promotion
- At **event − 2 days** the system marks every `seated` application as `awaiting_confirmation`. Admin shows a "send confirmations" queue (§7).
- The applicant taps **Confirm** or **Can't come** on their secret-link page.
- Can't come → `released`, and the next waitlisted applicant is promoted to `offered` with a response deadline (proposed: 12 h). They confirm or decline the same way.
- No response by the confirmation deadline (proposed: event − 1 day at 18:00) → the team chooses per gathering between "auto-release" and "hold". Promotion of the next person waitlisted continues until the gathering is full or the waitlist runs out.
- **Built in Sprint 3** (see docs/sprints/sprint-03.md): offers last 12 hours, the no-answer rule is a per-gathering setting (default hold), and the hourly check is a Cloudflare scheduled job. Status stays seated / waitlisted / cancelled, with confirmation, offer and reason as extra columns.
- State machine (concept):

```
applied → seated → awaiting_confirmation → confirmed → checked_in
                                         ↘ released
        → waitlisted → offered → confirmed …
                             ↘ expired / declined
(any) → cancelled_by_team
no-show = confirmed but never checked_in (computed after the event)
```

### 5.3 Check-in at the venue
- The admin check-in screen on a team phone lists confirmed attendees with search by name or last 4 phone digits. One tap checks someone in and assigns a name-tag number.
- Optional: the applicant shows a QR code from their secret-link page, and the team scans it.
- **Must tolerate bad venue connectivity.** The attendee list is cached on the device, check-ins queue locally and sync when the connection returns. Conflicts are trivial because check-in can only be set, never unset.
- Walk-ins (if allowed) get a quick-add with an on-site filming consent choice.

### 5.4 Event mode (cards, polls, exit survey)
- A big QR code and short URL on a slide/poster at the venue lead to `/<event-code>`. The page issues an **anonymous device token** with no login.
- Arrival card and "before" card on arrival, live poll(s) while the moderator runs them, "after" card and exit survey at closing.
- Moderator view: incoming arrival cards (the moderator picks a few that disagree), live poll results.
- **Live updates.** Short-interval polling (e.g. every 3–5 s) is enough for 40 people and works on any free host. Websockets/realtime are a nice-to-have, not a requirement.
- The physical paper cards from the concept doc stay as the fallback, and the team can type them in afterwards.

### 5.5 48-hour clip removal
- The removal window opens when the gathering ends and closes 48 h later (stored per gathering).
- Anyone on camera submits a request from their secret-link page. Someone who stepped in on the night without an application gets the same form through a short public URL plus their phone number.
- **Publishing gate.** Admin won't mark a gathering's clips as "cleared to publish" until the window has closed *and* every request is `done` or `rejected`. Achilles and Emmanuel use this status before posting.

### 5.6 Guest portal
- Once a guest is `confirmed`, the team creates their portal and secret link. The link goes out with the guest brief on WhatsApp.
- The portal shows the guest brief and question guide before recording; after recording it adds the announcement poster, quote posters, scripture card image, YouTube link once released, the full private photo set (download allowed), and the feedback form.
- Feedback form: short ratings and free text, plus an optional testimonial with explicit consent level. Testimonials go public only after a team member approves them.

### 5.7 Photo galleries
- Originals stay in **Google Drive**, which the team already uses and which costs nothing within current quota. The app stores the Drive file ID plus generated web-size versions (e.g. 400 px thumbnail and 1600 px view, WebP/JPEG).
- Guest portal: every photo for that episode, original available on demand.
- Public site: only photos flagged `public`.
- Rough volume: ~100 photos × ~4 MB × ~15 episodes/year ≈ 6 GB of originals. That's too big for most free app-storage tiers, which is why originals stay in Drive and the app only holds small derivatives (~150 KB each, ≈ 225 MB/year).

### 5.8 Guest pipeline and production
- Pipeline board: `prospect → request_sent → accepted / declined / no_reply → scheduled → recorded → released`.
- Single request: from a guest's record, the system builds the pre-filled `wa.me` link (with the proposed date) in the guest's language and records it as an OutboundMessage.
- **Bulk requests**, to send one request message to many prospective guests:
  1. **Enter recipients.** Paste or type rows of `Name, phone` (one per line; also accepts tab-separated rows pasted from a spreadsheet). Each row can also have an optional role/organisation and a language (default `en`).
  2. **Validate.** Phone numbers are normalised to E.164 (a local `6XX XXX XXX` becomes `+2376XXXXXXXX`). Rows are flagged if the number is invalid, repeated in the paste, already in the pipeline with an open request, or previously declined. You fix or drop flagged rows before continuing.
  3. **Pick a template** (`guest_request_batch` by default) and see a live preview for each row with the real name filled in. One-off edits to an individual row's message are allowed.
  4. **Confirm.** One transaction creates or reuses each Person and Guest (`request_sent` on send), a GuestRequest per row, a RequestBatch, and one `queued` OutboundMessage per row.
  5. **Send** through the send queue (§7): one personalised message per person, each needing one tap on Send in WhatsApp.
  - Progress is saved, so a batch can be paused and resumed later or from another team member's phone.
  - WhatsApp itself shows if a number isn't on WhatsApp when the chat opens. The sender marks the row `not_on_whatsapp`, and the guest record is flagged for another contact route.
- Weekly production view: this week's episode, the Sun/Wed/Thu/Fri milestones, and the Saturday checklist. The current Cowork scheduled task can keep reading the Sheets backup until this view replaces it.

### 5.9 Public episode pages
- A scheduled job (daily) calls the **YouTube Data API** (free quota is far beyond what we need) for channel stats (subscriber count) and the uploads list, then matches videos to Episodes by video ID.
- Episode pages: embedded video (click-to-load thumbnail so the ~1 MB YouTube player isn't loaded on page open), guest bio, quote posters, public photos, approved testimonial.

### 5.10 Dashboard
- YouTube subscribers over time (daily snapshot; target 200 by end of 2026, currently 77), episodes released vs target.
- Per gathering: applications, seated/waitlisted, confirmed, checked in, no-show rate, distinct speakers, exit-survey averages, return rate (attendees who also attended the previous gathering, matched by Person).
- Guest pipeline counts by status.

## 6. State summaries
Covered in §5. The canonical lists of state values live in code as enums, and each transition is written to AuditLog.

## 7. Messaging (WhatsApp)

| Option | Cost | Effort | Verdict |
|---|---|---|---|
| **Click-to-chat (`wa.me`) links generated by the app, sent by a team member's phone** | Free | Low | **v1.** The same pattern the team uses today. |
| WhatsApp Business Cloud API (automated sends) | Per-conversation fees after the free allowance; needs Meta business verification and pre-approved templates | Medium/high | Later, if volume justifies it. |
| SMS gateway | Paid per message | Medium | No. |
| Email | Free | Low | Secondary channel only, when someone gives an email address. |

**Decision (27 Nov 2026):** v1 uses `wa.me` links and a send queue. The Cloud API is the planned upgrade if one-click sending later becomes worth paying for. Unofficial automation tools that drive WhatsApp Web or a phone are **ruled out**: they break WhatsApp's terms of service and could get FTH's main number (+237 653 358 563) banned.

WhatsApp doesn't let an outside app press Send, so **fully automatic sending is impossible on the free option**. The send queue keeps the manual part as small as possible:

- One queue serves every message type: guest requests (single and bulk), Common Ground confirmations, waitlist offers, link re-sends.
- The queue is a mobile screen listing `queued` messages, e.g. "Batch 'Dec guests', 4 of 12 sent". It works best on the phone that holds the FTH WhatsApp account.
- Tapping **Send next** marks the message `opened` and opens `https://wa.me/<number>?text=<encoded message>`. WhatsApp shows the chat with the text already written, and the team member taps Send.
- Back in the app, the queue asks for the result: **Sent** / **Not on WhatsApp** / **Skip**. Then it moves to the next one. About 5 seconds per message.
- The queue never shows the same message twice unless the team re-queues it, which stops double sends after an interruption.
- All message text comes from MessageTemplates (EN/FR, placeholders). The rendered text is stored on the OutboundMessage, so we always know exactly what each person received.

**Planned upgrade: WhatsApp Business Cloud API.** The data model already has everything this needs (`channel`, provider template ID, provider message ID), so the upgrade means adding the feature, not rebuilding:
- A per-batch **Send automatically** button that sends every queued message through the API with no taps. Status updates come back through Meta's webhooks (sent, delivered, read, failed). A failure for a number not on WhatsApp sets `not_on_whatsapp` automatically.
- Prerequisites: Meta Business account and verification, a dedicated phone number (it can't stay on the WhatsApp app at the same time), a payment method, and Meta approval of each template.
- Cost: outreach to new contacts uses paid "marketing" templates, charged per message at Cameroon's rate (a few US cents; check Meta's current rate card). Replies to people who message FTH first are cheaper or free within the 24-hour service window.
- Keep an eye on the number's quality rating. Cold outreach that recipients block or report lowers it and can limit sending.
- The free send queue stays available as a fallback even after the upgrade.

## 8. Authentication and secret links

**Team:** Google sign-in restricted to an allow-list of team emails. Sessions use secure, HTTP-only cookies.

**Secret links (guests, applicants):**
- Token: ≥128 bits from a CSPRNG, URL-safe (e.g. 22 base64url characters). `/g/<token>` for guests, `/a/<token>` for applicants.
- Only a **hash** of the token is used to check it, so a leaked database doesn't leak working links. Each link is also stored **encrypted** with a Cloudflare secret (`LINK_KEY`) so the team can resend the same link (ADR 0016, 27 Nov 2026). Queued messages keep `{link}` as a placeholder until the moment of sending.
- Each link has a single scope, so one token opens one guest portal or one application.
- Revocable and re-issuable from admin (for "I lost my link" or "someone forwarded my link").
- Expiry: applicant links expire 30 days after their gathering; guest links don't expire by default (guests come back for photos).
- No personal data in the URL beyond the token. Pages behind links send `noindex` and `Referrer-Policy: no-referrer`.
- Sensitive actions (removal request, cancelling) need only the link; they're low-harm and reversible by the team.

**Event mode:** a per-gathering event code (shown at the venue) plus a random device token kept in the browser. Nothing identifies the person.

## 9. Privacy and data protection

All 5 team members can access everything (decision). The controls below reduce risk without restricting that access.

### 9.1 Baseline controls
- Logins are personal (no shared team account) and listed in AuditLog. Turn on 2-step verification for team Google accounts.
- **Audit log** on every view of an export and every change to personal data.
- Exports (CSV, Sheets backup) contain personal data, so the backup Sheet is shared only with the 5 team accounts and never "anyone with the link".
- HTTPS everywhere (free with every reasonable host).

### 9.2 Legal
Cameroon adopted a personal data protection law in December 2024 (Law No. 2024/017). **To check:** its consent, purpose-limitation, retention and data-subject-rights requirements, plus any registration duty with the data protection authority, before applications open. The design already supports consent records, deletion on request and retention limits.

### 9.3 Data minimisation
- **Age:** collect only a "I am 18 or older" confirmation (plus optional age bracket for audience stats such as 18–21 / 22–25 / 26–35 / 36+). Don't collect date of birth; the overview's "ages" needs no more than that.
- Phone number is the only required contact detail.
- Filming consent stores the **exact consent text version** the person agreed to, with a timestamp.

### 9.4 Anonymity by design
Arrival cards, before/after cards, polls and exit surveys **never link to a Person**, even internally. The concept promises anonymous voices, and the data model should enforce that rather than rely on policy. The engagement tally uses name-tag numbers only.

### 9.5 Retention (proposed; the team should confirm)
| Data | Keep |
|---|---|
| Applications of people who never attended | Delete or anonymise 6 months after the gathering |
| Attendee identity (Person + attendance) | Until 12 months after their last attendance (needed for return rate), then anonymise |
| Filming consent records | As long as any published clip featuring them stays online |
| Removal requests | 12 months |
| Anonymous cards, polls, surveys | Indefinitely (no personal data) |
| Guest data and feedback | Indefinitely, unless the guest asks for deletion |
| Audit log | 24 months |

A scheduled job applies these rules. There should also be an admin "delete this person" action for individual requests.

### 9.6 Sensitive disclosures
The concept doc mentions people sharing something painful and a trusted counsellor or pastor for referrals. **None of that content is recorded in the system.** At most there's a private, free-text team note on an attendee, and the doc should say it's not for clinical or sensitive detail.

## 10. Internationalisation (EN + FR at launch)
- All UI strings live in message catalogues (`en`, `fr`). No hard-coded text in components.
- Language comes from, in order: the `?lang=` URL parameter, then the Person's stored preference, then the browser's `Accept-Language`, then `en`. A visible EN | FR toggle on every public page.
- Team-authored content that faces the public (gathering topic, prompt questions, poll questions, episode summary, guest bio, message templates) has **two fields** (`_en`, `_fr`). Admin flags any missing translation before publishing.
- Consent texts are versioned per language.
- Dates and times are shown in Africa/Douala time (WAT, UTC+1) and formatted per locale.
- Pidgin is spoken at gatherings, but it isn't a UI language. Free-text answers accept any language.

## 11. Google Sheets/Drive as backup
"Existing frameworks remain as backup" translates into:
- A **nightly one-way export** from the app into the existing "FTH Guest Tracker" Sheet, keeping its current column layout so nothing downstream breaks (the Cowork Saturday task), plus a new "FTH Common Ground" Sheet. The app is the source of truth, and nothing is ever read back from Sheets.
- Drive keeps photo originals and guest folders as today. The app links to them and doesn't replace them.
- Separately, use the data store's own backups (daily snapshot, plus a weekly downloaded dump kept for 4 weeks).
- **Break-glass mode.** If the app is down on event day, the team can work from the latest Sheet export (attendee list, consent) on paper.

## 12. Non-functional requirements
| Area | Target |
|---|---|
| Public page weight | ≤ 200 KB transferred on first load (excluding images the user opens); application form works with JS disabled or slow to load |
| Speed | Usable within 3 s on a throttled "Slow 4G" profile on a mid-range Android |
| Images | Responsive sizes, lazy-loaded, WebP with JPEG fallback |
| Availability | Best effort (free tier), plus the break-glass plan above for event days |
| Concurrency | Application submits are safe when ~100 people hit the form in the first minutes after posting |
| Abuse | Rate limiting on the public form, a honeypot field, and a free CAPTCHA (e.g. Cloudflare Turnstile) only if spam shows up |
| Accessibility | WCAG 2.1 AA contrast (forest green #1B5E3A on white passes), tap targets ≥ 44 px, labelled fields |
| Brand | #1B5E3A, white, near-black text; Poppins (self-host the 2–3 weights we use to save bytes); logo from [FTH-Logo.jpg](FTH-Logo.jpg), turned into an SVG |
| Observability | Error tracking on a free tier, plus a simple "last nightly export / last YouTube sync" health panel in admin |

## 13. Requirements for the tech stack discussion
Any stack we pick needs to provide or allow:
1. **Free hosting** with HTTPS and a usable free subdomain, and no cold start that breaks the "3 s on slow 4G" target for the public form.
2. A data store with **transactions** (for seat allocation) and a free tier comfortably above ~50 MB / modest traffic, plus automated backups.
3. **Scheduled jobs** (nightly export, YouTube sync, confirmation queue at event − 2 days, retention cleanup) on the free tier.
4. Google OAuth for team login.
5. Server-side Google APIs (Sheets, Drive, YouTube) through a service account.
6. First-class i18n and server-rendered pages (for weight and slow phones).
7. Small object storage (≈ 250 MB/year of image derivatives), or derivatives stored alongside originals in Drive.
8. One codebase, one deploy, maintainable by one person.
9. A path to paid tiers or a custom domain later without a rewrite.

Free-tier limits change often. We should check current limits when we choose the stack rather than trust old numbers.

## 14. Phased roadmap

| Phase | Scope | Target |
|---|---|---|
| **0. Foundations** | Stack decision, repo, CI/deploy, brand system (EN/FR), team login, data model, AuditLog, Sheets export, secret-link mechanism | Dec 2026 |
| **1. Common Ground: join** | Gathering setup, application form + cap/waitlist + consent, applicant page, WhatsApp send queue, confirmations and waitlist promotion, check-in (offline-tolerant) | Ready before applications open (Jan 2027+) |
| **2. Common Ground: event and after** | Event mode (cards, polls, exit survey), moderator view, engagement tally, 48 h removal + publishing gate, per-gathering stats | Before the first gathering; can be simplified with paper fallback |
| **3. Guest portals** | Guest records + secret links, assets, Drive-backed galleries, feedback + testimonials | After first gathering |
| **4. Podcast operations and public site** | Guest pipeline, single and bulk guest requests via the send queue, weekly production + Saturday checklist, YouTube sync, public episode pages, dashboard | After Common Ground has run once |
| **5. Payments** | Tickets via MTN MoMo / Orange Money, most likely through a local aggregator rather than direct operator APIs | When tickets are introduced |

Migration: import the current Guest Tracker (EP01 to EP05, Rholyn Bongnwi Talah's request) into the new data store during Phase 3 or 4, using a one-off script.

## 15. Open questions
1. **Tech stack** (separate discussion, §13).
2. **Retention periods** (§9.5): confirm or adjust.
3. **Legal check** under Cameroon Law 2024/017 (§9.2): who does it, and does FTH need to register?
4. **Unconfirmed seats** at the deadline: auto-release or hold for the team to decide (§5.2)? Offer window length for promoted waitlisters (proposed 12 h)?
5. **Walk-ins** at gatherings: allowed when there's space?
6. **Re-application priority:** should returning attendees or past podcast guests get priority, or is it strictly first come, first served?
7. **Common Ground identity:** separate sub-brand mark/colour, or the same FTH look with a "Common Ground" wordmark?
8. **Public testimonials:** guest only, or Common Ground attendees too (with consent)?
9. **Who besides Akumbom** gets technical access (deploys, database console)? A second person with break-glass access is strongly recommended.
10. **Episode duration and language** on public pages. The master plan says English only, 30–45 min; the current overview says 30–60 min. Confirm which to show.

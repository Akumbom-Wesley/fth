# 0008. UI design direction: editorial, light-first, people as the visual

- Status: Accepted
- Date: 2026-11-27
- Deciders: Akumbom Wesley

## Context
The goal is an "extremely clean and professional" UI. Inspiration so far:

- **SoundCloud, as analysed by Refero** ([link](https://styles.refero.design/style/35f89ccd-614d-4f8f-9cce-bb94309df237)): achromatic chrome, imagery supplies the colour, a single accent used sparingly, flat surfaces (no shadows, inset hairlines), 4 px radii, 4 px spacing base, 1200 px max width, and a very light display weight for "editorial restraint".
- **Acquired** ([acquired.fm](https://www.acquired.fm/)): a content-led, catalogue-like podcast site. Hero with a play action, "recent releases" row, episode list (art, meta line, title, short description, platform links), filter pills, a listener-testimonial wall, a subscribe block, and a community call to action. Lowercase section labels.
- **OpenLane landing page (Dribbble):** couldn't be fetched automatically. *To do: add notes or a screenshot.*

Other constraints:
- The brand already says clean, minimal and timeless, not loud: forest green #1B5E3A, white, near-black, and one sans-serif doing all the work (Poppins). The set philosophy is "let the people be the visual" (podcast plan §5).
- Users are mostly on mid-range Android phones on mobile data, often outdoors, arriving from WhatsApp.
- English and French (0006). French strings run about 15 to 25% longer.

## Decision

### Principles
1. **People are the visual.** Guest portraits and gathering photos carry the colour and emotion, and the interface stays quiet around them. This is the SoundCloud lesson applied to FTH's set philosophy.
2. **Editorial, not SaaS.** Pages read like a well-set magazine: large confident headlines, generous whitespace, strong typographic hierarchy, very little decoration. No gradients, glassmorphism, or illustration packs.
3. **One accent, used with intent.** Forest green is for primary actions, links and key brand moments only. Everything else is neutral.
4. **Flat and precise.** Hairline borders instead of shadows, small consistent radii, aligned to a strict spacing grid.
5. **Light-first.** White and very light grey surfaces read best outdoors and in sunlight, and match the brand. A dark "stage" band (green-black) is allowed for hero or episode moments, echoing the studio. Dark mode is supported through tokens but isn't the main design target.
6. **Mobile is the real design.** Design at 360 px wide first and scale up. A single column on phones, the primary action within thumb reach, and nothing that needs hover.
7. **Study the references, not low data.** (Changed 28 Nov 2026, Akumbom: "forget about designing for low connectivity or offline... i gave you websites to study and mimic.") Public pages follow acquired.fm (light site, full-height dark hero with an artwork wall, Play in the page, large episode cards) and SoundCloud (artwork supplies the colour, flat, square 4 px corners, very light huge headlines). Full-resolution images and rich motion are fine. Real text instead of text in images. Motion is CSS only, never a JavaScript animation library.

### Starting tokens (to refine in a design pass)
| Token | Value | Use |
|---|---|---|
| `brand` | `#0D4528` | Primary buttons, links, focus ring, brand marks. Matches the logo (changed from #1B5E3A on 27 Nov 2026). About 11:1 on white. |
| `brand-hover` | `#0A361F` | Hover/pressed |
| `brand-tint` | `#E7EFEA` | Selected states, subtle highlight backgrounds |
| `ink` | about `#111412` | Primary text |
| `ink-muted` | about `#5B635E` | Secondary text and meta lines (must keep ≥ 4.5:1) |
| `line` | about `#E3E6E4` | Hairline borders and dividers |
| `surface` | `#FFFFFF` | Page |
| `surface-alt` | about `#F5F6F5` | Alternate bands and input fills |
| `stage` | about `#0E1A13` | Optional dark hero/episode band |
| status colours | muted green / amber / red | Admin statuses only, never decorative |

- **Typography** (changed 28 Nov 2026, Akumbom: "change this poppins... use something more modern"): **Inter** only, the variable version with optical sizing. Display headlines can go as light as 100 to 300 at very large sizes with tight tracking (the SoundCloud look); body 400; headings and UI 600. Self-hosted; browsers fetch only the Latin and Latin Extended files.
- **Spacing:** 4 px base. Section rhythm 56 px on mobile, 96 px on desktop. Max content width 1200 px, and about 680 px for reading text.
- **Radius:** 6 px for controls, 8 px for cards and images, full rounding for pills/chips.
- **Elevation:** none by default. Use a 1 px `line` border or inset hairline. A shadow only on floating layers (menus, dialogs, toasts).
- **Motion** (updated 28 Nov 2026, after Akumbom found the home page "bland and dry"): 150 to 200 ms ease-out for state changes. Public pages may also use purposeful motion: headlines rising in on load, sections rising in as they scroll into view, a slow pulse on the main play button, a slowly moving guest strip, and cards lifting on hover. CSS only, and all of it switches off under `prefers-reduced-motion`.
- **Stage band colours:** `stage-line` #1F3127 for hairlines and `brand-glow` #8FCAA4 (the brand green lightened) for accents on the dark band, where the logo green is too dark to read.

### Page patterns
- **Public home:** hero with the latest episode (guest portrait, title, Watch). A "recent episodes" row. The FTH philosophy in one line ("Listen. Model. Grow."). A Common Ground band with the next gathering and an Apply button. Testimonial wall. WhatsApp community / YouTube subscribe calls to action. Footer.
- **Episode page:** guest portrait header, click-to-load video, guest bio, quote posters, public photo strip, testimonial, previous/next episode.
- **Application form and secret-link pages:** single column, one question group per screen section, large inputs, a sticky primary button, a clear status badge ("You're in: seat 23" / "Waitlist #4"), reassuring copy about consent and anonymity.
- **Event mode:** extra-large type and tap targets, high contrast, one action per screen.
- **Admin:** denser and utilitarian. Same tokens with tighter spacing, tables on desktop and stacked cards on phones. The send queue and check-in screens are designed for one-handed phone use.

## Consequences
- A distinct, calm look that won't age quickly and holds up even with phone-shot photos.
- Depends on good photography. Each episode needs at least one strong guest portrait (add it to the shoot checklist).
- Every screen needs an EN and FR pass for text length.
- A short design pass is needed to lock the tokens, plus a small reference page in the app that shows every component.
- **Open:** Common Ground's sub-identity (ARCHITECTURE §15 Q7). Proposal: same system, a "Common Ground" wordmark, and a warmer secondary neutral rather than a second accent colour.

## Alternatives considered
- **Dark-first, as on SoundCloud:** striking for media, but weaker in sunlight on phone screens, off-brand (white base), and it demands consistently great photography.
- **Default shadcn/SaaS look:** fast to build but generic. It would look like every startup dashboard.

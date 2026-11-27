# 0015. French at /fr addresses, with typed translation files

- Status: Accepted
- Date: 2026-11-27
- Deciders: Akumbom Wesley

## Context
[0006](0006-english-and-french-at-launch.md) requires English and French on every public screen. Links are mostly shared on WhatsApp, so a link should open in the language it was shared in. ADR [0010](0010-cloudflare-react-router-stack.md) had pencilled in Paraglide JS for translations.

## Decision
- **Addresses:** English at `/...`, French at `/fr/...`. The language always comes from the address, never from a cookie. `/en/...` and any other prefix return 404.
- **Switching:** an EN | FR switch in the header links to the same page in the other language.
- **Translation files:** plain TypeScript files, `app/i18n/messages/en.ts` and `fr.ts`. The French file must have every English key, so a missing French text **fails the build**. Tests also check that placeholders like `{year}` match and that no text uses an em dash.
- **Paraglide JS is not used for now.** With a few dozen texts, two typed files are simpler and have no build plugin. If the text grows large enough to hurt page weight, we switch to per-language loading or Paraglide, and record that here.
- The tagline "Listen. Model. Grow." stays in English in both languages, because it is part of the logo.
- The team admin area is English only (0006 covers public screens).

## Consequences
- Shared links open in the right language, and search engines can index both.
- Adding a text means adding it to both files. The build catches anything forgotten.
- Both languages' texts currently ship to the browser. That's small now, so we watch it against the performance budget.

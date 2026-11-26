# 0009. Tailwind CSS + shadcn/ui for the UI layer

- Status: Accepted
- Date: 2026-11-27
- Deciders: Akumbom Wesley

## Context
We need a UI toolkit that can produce the look in 0008, gives accessible building blocks for a fairly component-heavy admin (tables, dialogs, comboboxes, date pickers, toasts), fits a solo maintainer, and stays inside the mobile performance budget (≤ 200 KB first load on public pages, ARCHITECTURE §12).

## Decision
Use **Tailwind CSS** for styling and **shadcn/ui** for components, under these conditions:

1. **Theme first.** Map 0008's tokens onto shadcn's CSS variables (`--primary`, `--border`, `--radius`, …) and Tailwind's theme before building screens. Restyle the default components so the result doesn't look like stock shadcn.
2. **Two tiers.**
   - *Public pages* (site, episode pages, application form, secret-link pages, event mode): mostly custom editorial layouts in Tailwind, server-rendered, with only a few interactive shadcn components. Little client JavaScript.
   - *Admin*: heavier use of shadcn (data table, dialog, sheet, command, form, toast).
3. **Progressive enhancement for public forms.** The application form must submit as a plain HTML form when JavaScript is slow or missing. Client-side validation is a layer on top; the server always validates.
4. **We own the code.** shadcn components are copied into the repo (`components/ui`), not installed as a dependency. Keep them close to upstream so updates stay easy, and put FTH-specific components in a separate folder.
5. **Accessibility** comes from Radix primitives (focus management, keyboard, ARIA). Don't replace them with custom div-based widgets.

## Consequences
- **This commits the front end to React.** The stack decision is narrowed to React-based frameworks (e.g. Next.js, React Router/Remix, or Astro with React islands). Svelte or Vue would need community ports (shadcn-svelte, shadcn-vue) and would reopen this ADR.
- Tailwind only ships the classes actually used, so CSS stays small (typically ≤ 20 KB). The JavaScript cost comes from React and the interactive components, which is why public pages must stay mostly server-rendered.
- Faster solo development: the ecosystem is large, well documented, and well known to AI coding tools.
- Risk of the generic look: mitigated by condition 1 and the 0008 principles.
- Component code becomes ours to maintain. Upstream fixes are merged by hand.

## Alternatives considered
- **Tailwind only, no component library:** smallest output, but accessible dialogs, menus and comboboxes would have to be built by hand, which is too much for one engineer.
- **Full component frameworks (MUI, Chakra, Mantine):** heavier runtime and a strong built-in look that fights the editorial direction.
- **Plain CSS / CSS modules with Radix primitives:** clean, but slower to build and fewer ready-made patterns.

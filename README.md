# Further Than Here: platform

The website and tools for **Further Than Here** (podcast) and **FTH Common Ground** (community), Bamenda, Cameroon. *Listen. Model. Grow.*

- Architecture: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- Decisions (ADRs): [docs/adr/](docs/adr/README.md)
- Sprints and backlog: [docs/sprints/](docs/sprints/README.md)

## Stack
React Router v8 (SSR) on Cloudflare Workers · D1 (SQLite) · R2 · Tailwind CSS v4 · shadcn/ui · TypeScript · pnpm. Reasoning in [ADR 0010](docs/adr/0010-cloudflare-react-router-stack.md).

## Getting started
Requires Node 22+ and pnpm 9.

```sh
pnpm install
pnpm dev          # http://localhost:5173
```

| Command | What it does |
|---|---|
| `pnpm dev` | Local dev server (runs in the Workers runtime via the Cloudflare Vite plugin) |
| `pnpm check` | Everything CI runs: lint, typecheck, tests, build |
| `pnpm lint:fix` | Format and auto-fix lint issues (Biome) |
| `pnpm test` | Unit tests (Vitest) |
| `pnpm preview` | Production build served locally |
| `pnpm team:list --production` | Who can sign in to the team area (`--preview` / `--local` for the other databases) |
| `pnpm team:add --production --email a@b.com --name "Full Name"` | Let someone sign in |
| `pnpm team:remove --production --email a@b.com` | Stop someone signing in and end their sessions |

## Deployment
Cloudflare Workers Builds deploys automatically:
- push to `main` → production
- push to any other branch → its own preview URL

**Databases:** production uses `fth-db`; every branch preview uses `fth-db-preview`, so previews never see real data. Migrations live in `migrations/`. Cloudflare runs one deploy command for every branch, `scripts/deploy.mjs`. It reads the branch name: `main` migrates `fth-db` and deploys production; any other branch migrates `fth-db-preview` and creates a preview; if the branch is unknown it refuses. See the plan with `pnpm deploy:plan`. To apply them by hand: `pnpm db:migrate:all`.

No secrets live in this repo. Runtime secrets go in Cloudflare (`pnpm wrangler secret put NAME`); previews inherit them. Local ones go in `.dev.vars` (git-ignored). Current secrets: `GOOGLE_CLIENT_SECRET`.

## Project layout
```
app/            routes, components, styles (React Router app)
  components/ui shadcn/ui components (owned code; keep close to upstream)
  routes/       route modules
workers/        Worker entry + security headers
public/         static files
docs/           architecture, ADRs, sprints, source documents
```

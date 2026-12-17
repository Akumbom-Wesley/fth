#!/usr/bin/env node
/**
 * `pnpm build`. Cloudflare runs the build step for every branch, even when
 * it skips our deploy command, so database migrations happen here too.
 *
 *   On Cloudflare (WORKERS_CI set):
 *     first         -> lint, type check and tests. Any failure stops the
 *                      build, so a broken change never migrates or deploys.
 *                      (GitHub Actions is off since 17 Dec 2026; this is the
 *                      safety net instead.)
 *     main          -> migrate fth-db (production), then build
 *     other branch  -> migrate fth-db-preview, then build
 *     unknown       -> fail. Production is never the fallback.
 *   Anywhere else (laptop, GitHub Actions): just build.
 *
 * On Cloudflare, every non-main branch is also published as the preview
 * "test", at https://test-fth.bamenda.workers.dev. That one address is
 * registered with Google sign-in once, so the latest branch can always be
 * tested there. If that step fails, the build still succeeds.
 *
 * Migrations only add things, and Wrangler skips ones already applied,
 * so running them again in the deploy step is harmless.
 */
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { planFor } from "./deploy.mjs";

const require = createRequire(import.meta.url);
const binOf = (pkg, ...path) => join(dirname(require.resolve(`${pkg}/package.json`)), ...path);
const wrangler = binOf("wrangler", "bin", "wrangler.js");

function run(label, bin, args, { optional = false } = {}) {
  console.log(`\n> ${label} ${args.join(" ")}`);
  const result = spawnSync(process.execPath, [bin, ...args], { stdio: "inherit" });
  if (result.status !== 0) {
    console.error(`\nStep failed: ${label} ${args.join(" ")}`);
    if (optional) return;
    process.exit(result.status ?? 1);
  }
}

/** Runs a package.json script (pnpm lint, ...). Stops the build if it fails. */
function check(script) {
  console.log(`
> pnpm ${script}`);
  const result = spawnSync("pnpm", [script], { stdio: "inherit", shell: true });
  if (result.status !== 0) {
    console.error(`
Check failed: pnpm ${script}. Nothing was migrated or deployed.`);
    process.exit(result.status ?? 1);
  }
}

const branch = process.env.WORKERS_CI_BRANCH?.trim() ?? "";

if (process.env.WORKERS_CI) {
  check("lint");
  check("typecheck");
  check("test");
}

if (process.env.WORKERS_CI) {
  const plan = planFor(branch);
  if (!plan) {
    console.error("\nCould not tell which branch this is, so the build stopped.");
    process.exit(1);
  }
  console.log(`Branch "${branch}" -> migrate the ${plan.target} database`);
  run("wrangler", wrangler, plan.steps[0]);
}

run("react-router", binOf("@react-router/dev", "bin.cjs"), ["build"]);

if (process.env.WORKERS_CI && planFor(branch)?.target === "preview") {
  run("wrangler", wrangler, ["preview", "--name", "test"], { optional: true });
}

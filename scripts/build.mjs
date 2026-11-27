#!/usr/bin/env node
/**
 * `pnpm build`. Cloudflare runs the build step for every branch, even when
 * it skips our deploy command, so database migrations happen here too.
 *
 *   On Cloudflare (WORKERS_CI set):
 *     main          -> migrate fth-db (production), then build
 *     other branch  -> migrate fth-db-preview, then build
 *     unknown       -> fail. Production is never the fallback.
 *   Anywhere else (laptop, GitHub Actions): just build.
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

function run(label, bin, args) {
  console.log(`\n> ${label} ${args.join(" ")}`);
  const result = spawnSync(process.execPath, [bin, ...args], { stdio: "inherit" });
  if (result.status !== 0) {
    console.error(`\nStep failed: ${label} ${args.join(" ")}`);
    process.exit(result.status ?? 1);
  }
}

if (process.env.WORKERS_CI) {
  const branch = process.env.WORKERS_CI_BRANCH?.trim() ?? "";
  const plan = planFor(branch);
  if (!plan) {
    console.error("\nCould not tell which branch this is, so the build stopped.");
    process.exit(1);
  }
  console.log(`Branch "${branch}" -> migrate the ${plan.target} database`);
  run("wrangler", binOf("wrangler", "bin", "wrangler.js"), plan.steps[0]);
}

run("react-router", binOf("@react-router/dev", "bin.cjs"), ["build"]);

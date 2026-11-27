#!/usr/bin/env node
/**
 * The one deploy command Cloudflare runs for every branch (ADR 0013).
 *
 *   main          -> migrate fth-db (production), then `wrangler deploy`
 *   other branch  -> migrate fth-db-preview, then a Preview for that branch
 *   unknown       -> refuse. Production is never the fallback.
 *
 * Cloudflare Workers Builds sets WORKERS_CI_BRANCH. Locally we read git.
 * `--dry-run` prints the plan without running anything.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const PRODUCTION_BRANCH = "main";
const dryRun = process.argv.includes("--dry-run");

const require = createRequire(import.meta.url);
const wrangler = join(dirname(require.resolve("wrangler/package.json")), "bin", "wrangler.js");

function currentBranch() {
  const fromCi = process.env.WORKERS_CI_BRANCH?.trim();
  if (fromCi) return fromCi;
  if (process.env.WORKERS_CI) return ""; // in CI but no branch given: refuse below
  try {
    return execFileSync("git", ["rev-parse", "--abbrev-ref", "HEAD"], { encoding: "utf8" }).trim();
  } catch {
    return "";
  }
}

export function planFor(branch) {
  if (!branch || branch === "HEAD") return null;
  if (branch === PRODUCTION_BRANCH) {
    return {
      target: "production",
      steps: [["d1", "migrations", "apply", "fth-db", "--remote"], ["deploy"]],
    };
  }
  return {
    target: "preview",
    steps: [
      [
        "d1",
        "migrations",
        "apply",
        "fth-db-preview",
        "--remote",
        "-c",
        "wrangler.preview-db.jsonc",
      ],
      ["preview", "--name", branch],
    ],
  };
}

function run(step) {
  console.log(`\n> wrangler ${step.join(" ")}`);
  if (dryRun) return;
  const result = spawnSync(process.execPath, [wrangler, ...step], { stdio: "inherit" });
  if (result.status !== 0) {
    console.error(`\nStep failed: wrangler ${step.join(" ")}`);
    process.exit(result.status ?? 1);
  }
}

// Only run when called as a command, not when imported by tests.
const isMain = (process.argv[1] ?? "").split("\\").join("/").endsWith("scripts/deploy.mjs");

if (isMain) {
  const branch = currentBranch();
  const plan = planFor(branch);
  if (!plan) {
    console.error("\nCould not tell which branch this is, so nothing was deployed.");
    console.error("Production is only ever deployed from 'main'.\n");
    process.exit(1);
  }
  console.log(`Branch "${branch}" -> ${plan.target}${dryRun ? " (dry run)" : ""}`);
  for (const step of plan.steps) run(step);
}

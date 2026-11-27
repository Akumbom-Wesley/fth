#!/usr/bin/env node
/**
 * Manage who can sign in to the team area. Emails live only in the database,
 * never in the code.
 *
 *   pnpm team:list   --production|--preview|--local
 *   pnpm team:add    --production|--preview|--local  --email a@b.com --name "Full Name" [--role "Host"]
 *   pnpm team:remove --production|--preview|--local  --email a@b.com
 *
 * "remove" deactivates the member and ends their sessions; history is kept.
 */
import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);
const wranglerBin = join(dirname(require.resolve("wrangler/package.json")), "bin", "wrangler.js");

const args = process.argv.slice(2);
const command = args[0];
const flag = (name) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? undefined : args[i + 1];
};
const has = (name) => args.includes(`--${name}`);

function fail(message) {
  console.error(`\n${message}\n`);
  console.error(
    "Usage: pnpm team:list, team:add or team:remove with --production, --preview or --local",
  );
  process.exit(1);
}

const targets = ["production", "preview", "local"].filter(has);
if (targets.length !== 1) fail("Choose exactly one of --production, --preview or --local.");
const target = targets[0];

/** SQLite string literal. Doubling single quotes is the complete escape. */
const lit = (value) => `'${String(value).replace(/'/g, "''")}'`;

function d1(sql) {
  const base =
    target === "preview"
      ? ["d1", "execute", "fth-db-preview", "-c", "wrangler.preview-db.jsonc"]
      : ["d1", "execute", "fth-db"];
  const where = target === "local" ? ["--local"] : ["--remote"];
  const result = spawnSync(
    process.execPath,
    [wranglerBin, ...base, ...where, "--json", "--command", sql],
    {
      encoding: "utf8",
    },
  );
  if (result.status !== 0) {
    console.error(result.stderr || result.stdout);
    fail("The database command failed.");
  }
  return JSON.parse(result.stdout);
}

function validEmail(value) {
  const email = String(value ?? "")
    .trim()
    .toLowerCase();
  if (!/^[^\s@'"<>]+@[^\s@'"<>]+\.[a-z]{2,}$/.test(email)) fail(`Not a valid email: ${value}`);
  return email;
}

function validText(value, label, required = true) {
  const text = String(value ?? "").trim();
  if (required && !text) fail(`Please give a ${label}.`);
  const hasControlChar = [...text].some((c) => c.charCodeAt(0) < 32);
  if (hasControlChar || text.length > 100) fail(`That ${label} isn't allowed.`);
  return text;
}

const audit = (action, email) =>
  `INSERT INTO audit_log (actor_type, action, target_type, details) VALUES ('system', ${lit(action)}, 'team_member', ${lit(JSON.stringify({ email, by: "team command" }))});`;

if (command === "list") {
  const [out] = d1(
    "SELECT email, name, role_label AS role, CASE active WHEN 1 THEN 'yes' ELSE 'no' END AS active, last_sign_in_at FROM team_members ORDER BY active DESC, name;",
  );
  console.table(out.results);
} else if (command === "add") {
  const email = validEmail(flag("email"));
  const name = validText(flag("name"), "name");
  const role = validText(flag("role"), "role", false);
  d1(
    `INSERT INTO team_members (id, email, name, role_label) VALUES (${lit(randomUUID())}, ${lit(email)}, ${lit(name)}, ${role ? lit(role) : "NULL"}) ` +
      `ON CONFLICT(email) DO UPDATE SET name = excluded.name, role_label = excluded.role_label, active = 1; ${audit("team.member_added", email)}`,
  );
  console.log(`\nAdded ${name} <${email}> to the team (${target}).\n`);
} else if (command === "remove") {
  const email = validEmail(flag("email"));
  d1(
    `DELETE FROM sessions WHERE team_member_id IN (SELECT id FROM team_members WHERE email = ${lit(email)}); ` +
      `UPDATE team_members SET active = 0 WHERE email = ${lit(email)}; ${audit("team.member_removed", email)}`,
  );
  console.log(`\n${email} can no longer sign in (${target}). Their sessions were ended.\n`);
} else {
  fail("Unknown command.");
}

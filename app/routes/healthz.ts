import { env } from "cloudflare:workers";

/**
 * Health check (ADR 0012: reliability). Confirms the deployment is live and
 * the D1 database is reachable and migrated. Returns 503 if the DB check fails
 * so uptime monitors can alert on it. Exposes no personal data.
 */
export async function loader() {
  let db: "ok" | "error" = "ok";
  let schemaVersion: string | null = null;

  try {
    const row = await env.DB.prepare(
      "SELECT value FROM app_meta WHERE key = 'schema_version'",
    ).first<{ value: string }>();
    schemaVersion = row?.value ?? null;
    if (!schemaVersion) db = "error";
  } catch {
    db = "error";
  }

  const ok = db === "ok";
  return Response.json(
    {
      status: ok ? "ok" : "degraded",
      env: env.APP_ENV,
      db,
      schemaVersion,
      time: new Date().toISOString(),
    },
    { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}

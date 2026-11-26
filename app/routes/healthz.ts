import { env } from "cloudflare:workers";

/**
 * Health check (ADR 0012: reliability). Used to confirm a deployment is live.
 * Sprint 0 adds a D1 round-trip once the database binding exists.
 */
export function loader() {
  return Response.json(
    {
      status: "ok",
      env: env.APP_ENV,
      time: new Date().toISOString(),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

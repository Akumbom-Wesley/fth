import { env } from "cloudflare:workers";
import { getDb } from "~/db";
import { logAudit } from "~/lib/audit.server";
import { syncYouTube } from "~/podcast/episodes.server";
import { d1Sql, hourlyCheck } from "./lifecycle.server";
import { queueEffects } from "./notify.server";

/**
 * The hourly check (Sprint 3, item 3.6). Cloudflare runs it every hour on
 * production. The team can also run it from a gathering's page, which is
 * how it is tested on previews.
 */
export async function runHourlyCheck(now = new Date(), triggeredBy: string | null = null) {
  const db = getDb();
  const results = await hourlyCheck(d1Sql(env.DB), now);
  for (const [gatheringId, effects] of results) {
    await queueEffects(db, gatheringId, effects, triggeredBy);
    await logAudit(db, {
      actorType: triggeredBy ? "team" : "system",
      actorId: triggeredBy,
      action: "gathering.hourly_check",
      targetType: "gathering",
      targetId: gatheringId,
      details: {
        askedToConfirm: effects.confirmRequests.length,
        offered: effects.offers.length,
      },
    });
  }
  // Pick up new full-length videos (Sprint 4). A failure here must never
  // stop the Common Ground work above.
  try {
    await syncYouTube(db);
  } catch (error) {
    console.error("YouTube sync failed", error);
  }
  return results;
}

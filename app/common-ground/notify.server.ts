import { eq } from "drizzle-orm";
import { type Db, schema } from "~/db";
import { queueForApplications } from "~/messages/queue.server";
import type { Effects } from "./lifecycle.server";

/**
 * Queues the WhatsApp messages that follow from a change: "please confirm",
 * "a place has opened" and "you're confirmed". The team sends them from the
 * send queue (ADR 0007).
 */
export async function queueEffects(
  db: Db,
  gatheringId: string,
  effects: Effects,
  createdBy: string | null,
) {
  const [g] = await db
    .select({ number: schema.gatherings.number })
    .from(schema.gatherings)
    .where(eq(schema.gatherings.id, gatheringId))
    .limit(1);
  if (!g) return;
  const jobs = [
    { ids: effects.confirmRequests, key: "cg_confirm_request", label: "Please confirm" },
    { ids: effects.offers, key: "cg_offer", label: "Place offers" },
    { ids: effects.confirmed, key: "cg_confirmed", label: "Confirmed" },
  ];
  for (const job of jobs) {
    if (job.ids.length === 0) continue;
    await queueForApplications(db, {
      gatheringId,
      applicationIds: job.ids,
      templateKey: job.key,
      createdBy,
      batchLabel: `${job.label}, Common Ground #${g.number}`,
    });
  }
}

export async function gatheringOf(db: Db, applicationId: string) {
  const [row] = await db
    .select({ gatheringId: schema.applications.gatheringId })
    .from(schema.applications)
    .where(eq(schema.applications.id, applicationId))
    .limit(1);
  return row?.gatheringId;
}

import { and, asc, eq, inArray, isNull, sql } from "drizzle-orm";
import { unseal } from "~/auth/seal";
import { formatBamendaDateTime } from "~/common-ground/time";
import { type Db, schema } from "~/db";
import { renderMessage } from "./render";

/**
 * The WhatsApp send queue (ARCHITECTURE section 7). Messages are queued with
 * everything filled in except {link}. The link is unlocked only when a team
 * member is about to open WhatsApp, and is never stored readable.
 */
const nowIso = () => new Date().toISOString();

export async function listTemplates(db: Db) {
  return db.select().from(schema.messageTemplates).orderBy(asc(schema.messageTemplates.label));
}

export async function getTemplate(db: Db, key: string) {
  const [t] = await db
    .select()
    .from(schema.messageTemplates)
    .where(eq(schema.messageTemplates.key, key))
    .limit(1);
  return t;
}

export async function updateTemplate(
  db: Db,
  key: string,
  body: { bodyEn: string; bodyFr: string },
  memberId: string,
) {
  await db
    .update(schema.messageTemplates)
    .set({
      ...body,
      version: sql`${schema.messageTemplates.version} + 1`,
      updatedBy: memberId,
      updatedAt: nowIso(),
    })
    .where(eq(schema.messageTemplates.key, key));
}

/**
 * Queues one templated message per application. Applications that already
 * have the same message waiting in the queue are skipped, so pressing the
 * button twice never sends twice.
 */
export async function queueForApplications(
  db: Db,
  opts: {
    gatheringId: string;
    applicationIds: string[];
    templateKey: string;
    /** Null when the system queued it (for example the hourly check). */
    createdBy: string | null;
    batchLabel: string;
  },
): Promise<{ queued: number; alreadyQueued: number; batchId: string | null }> {
  const template = await getTemplate(db, opts.templateKey);
  if (!template || opts.applicationIds.length === 0) {
    return { queued: 0, alreadyQueued: 0, batchId: null };
  }
  const [g] = await db
    .select()
    .from(schema.gatherings)
    .where(eq(schema.gatherings.id, opts.gatheringId))
    .limit(1);
  if (!g) return { queued: 0, alreadyQueued: 0, batchId: null };

  const apps = await db
    .select({
      id: schema.applications.id,
      personId: schema.applications.personId,
      name: schema.applications.name,
      language: schema.applications.language,
    })
    .from(schema.applications)
    .where(
      and(
        eq(schema.applications.gatheringId, g.id),
        inArray(schema.applications.id, opts.applicationIds),
      ),
    );

  const waiting = await db
    .select({ applicationId: schema.outboundMessages.applicationId })
    .from(schema.outboundMessages)
    .where(
      and(
        eq(schema.outboundMessages.templateKey, template.key),
        inArray(schema.outboundMessages.status, ["queued", "opened"]),
        inArray(
          schema.outboundMessages.applicationId,
          apps.map((a) => a.id),
        ),
      ),
    );
  const skip = new Set(waiting.map((w) => w.applicationId));
  const toQueue = apps.filter((a) => !skip.has(a.id));
  if (toQueue.length === 0) return { queued: 0, alreadyQueued: skip.size, batchId: null };

  const batchId = toQueue.length > 1 ? crypto.randomUUID() : null;
  const inserts = toQueue.map((a) =>
    db.insert(schema.outboundMessages).values({
      id: crypto.randomUUID(),
      personId: a.personId,
      applicationId: a.id,
      templateKey: template.key,
      templateVersion: template.version,
      language: a.language,
      body: renderMessage(a.language === "fr" ? template.bodyFr : template.bodyEn, {
        name: a.name,
        number: g.number,
        date: formatBamendaDateTime(g.startsAt, a.language),
        venue: g.venue,
        group:
          g.whatsappGroupUrl ||
          (a.language === "fr" ? "nous vous l'enverrons bientôt" : "we'll send it soon"),
      }),
      batchId,
      createdBy: opts.createdBy,
    }),
  );
  const batch = batchId
    ? [
        db.insert(schema.messageBatches).values({
          id: batchId,
          label: opts.batchLabel,
          templateKey: template.key,
          createdBy: opts.createdBy,
        }),
      ]
    : [];
  await db.batch([...batch, ...inserts] as [(typeof inserts)[number], ...typeof inserts]);
  return { queued: toQueue.length, alreadyQueued: skip.size, batchId };
}

/** The message to work on: one already opened (waiting for its result) first. */
export async function nextMessage(db: Db) {
  const [m] = await db
    .select({
      id: schema.outboundMessages.id,
      status: schema.outboundMessages.status,
      body: schema.outboundMessages.body,
      language: schema.outboundMessages.language,
      applicationId: schema.outboundMessages.applicationId,
      guestId: schema.outboundMessages.guestId,
      templateLabel: schema.messageTemplates.label,
      batchLabel: schema.messageBatches.label,
      name: schema.people.name,
      phone: schema.people.phoneE164,
    })
    .from(schema.outboundMessages)
    .innerJoin(schema.people, eq(schema.people.id, schema.outboundMessages.personId))
    .innerJoin(
      schema.messageTemplates,
      eq(schema.messageTemplates.key, schema.outboundMessages.templateKey),
    )
    .leftJoin(schema.messageBatches, eq(schema.messageBatches.id, schema.outboundMessages.batchId))
    .where(inArray(schema.outboundMessages.status, ["queued", "opened"]))
    .orderBy(
      sql`CASE ${schema.outboundMessages.status} WHEN 'opened' THEN 0 ELSE 1 END`,
      asc(schema.outboundMessages.createdAt),
      asc(schema.outboundMessages.id),
    )
    .limit(1);
  return m;
}

export async function queueCounts(db: Db) {
  const [row] = await db
    .select({
      waiting: sql<number>`sum(case when ${schema.outboundMessages.status} in ('queued','opened') then 1 else 0 end)`,
    })
    .from(schema.outboundMessages);
  return { waiting: Number(row?.waiting ?? 0) };
}

/** Bulk sends that still have messages waiting, with progress. */
export async function openBatches(db: Db) {
  const rows = await db
    .select({
      id: schema.messageBatches.id,
      label: schema.messageBatches.label,
      createdAt: schema.messageBatches.createdAt,
      total: sql<number>`count(${schema.outboundMessages.id})`,
      done: sql<number>`sum(case when ${schema.outboundMessages.status} in ('sent','skipped','not_on_whatsapp') then 1 else 0 end)`,
    })
    .from(schema.messageBatches)
    .innerJoin(
      schema.outboundMessages,
      eq(schema.outboundMessages.batchId, schema.messageBatches.id),
    )
    .groupBy(schema.messageBatches.id)
    .orderBy(asc(schema.messageBatches.createdAt));
  return rows
    .map((r) => ({ ...r, total: Number(r.total), done: Number(r.done ?? 0) }))
    .filter((r) => r.done < r.total);
}

export async function markOpened(db: Db, id: string) {
  await db
    .update(schema.outboundMessages)
    .set({ status: "opened", openedAt: nowIso() })
    .where(and(eq(schema.outboundMessages.id, id), eq(schema.outboundMessages.status, "queued")));
}

export async function markDone(
  db: Db,
  id: string,
  status: "sent" | "skipped" | "not_on_whatsapp",
  memberId: string,
) {
  await db
    .update(schema.outboundMessages)
    .set({ status, doneAt: nowIso(), doneBy: memberId })
    .where(
      and(
        eq(schema.outboundMessages.id, id),
        inArray(schema.outboundMessages.status, ["queued", "opened"]),
      ),
    );
}

/**
 * The application's current private link, unlocked, or null if it can't be
 * resent (made before links were locked, or no LINK_KEY). Read-only.
 */
export async function currentLinkCode(
  db: Db,
  scope: { type: "application" | "guest"; id: string },
  key: string | undefined,
  now = new Date(),
): Promise<string | null> {
  const links = await db
    .select({
      sealed: schema.accessLinks.tokenSealed,
      expiresAt: schema.accessLinks.expiresAt,
    })
    .from(schema.accessLinks)
    .where(
      and(
        eq(schema.accessLinks.scopeType, scope.type),
        eq(schema.accessLinks.scopeId, scope.id),
        isNull(schema.accessLinks.revokedAt),
      ),
    )
    .orderBy(sql`${schema.accessLinks.createdAt} DESC`)
    .limit(1);
  const link = links[0];
  if (!link) return null;
  if (link.expiresAt && Date.parse(link.expiresAt) <= now.getTime()) return null;
  return unseal(link.sealed, key);
}

export function privateLinkUrl(
  origin: string,
  language: "en" | "fr",
  code: string,
  kind: "application" | "guest" = "application",
) {
  return `${origin}${language === "fr" ? "/fr" : ""}/${kind === "guest" ? "r" : "a"}/${code}`;
}

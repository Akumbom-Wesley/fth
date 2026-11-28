import { and, asc, desc, eq, isNull, sql } from "drizzle-orm";
import { randomToken, sha256 } from "~/auth/crypto";
import { seal } from "~/auth/seal";
import { type Db, schema } from "~/db";
import type { Gathering } from "~/db/schema";
import type { GatheringInput } from "./gathering-form.server";
import type { Counts } from "./state";

const nowIso = () => new Date().toISOString();

/** Places taken (including open offers) and people still waiting. */
export async function countsFor(db: Db, gatheringId: string): Promise<Counts> {
  const a = schema.applications;
  const [row] = await db
    .select({
      seated: sql<number>`sum(case when ${a.status} = 'seated' or (${a.status} = 'waitlisted' and ${a.offerExpiresAt} is not null) then 1 else 0 end)`,
      waitlisted: sql<number>`sum(case when ${a.status} = 'waitlisted' and ${a.offerExpiresAt} is null then 1 else 0 end)`,
    })
    .from(a)
    .where(eq(a.gatheringId, gatheringId));
  return { seated: Number(row?.seated ?? 0), waitlisted: Number(row?.waitlisted ?? 0) };
}

export async function listGatherings(db: Db) {
  const gatherings = await db
    .select()
    .from(schema.gatherings)
    .orderBy(desc(schema.gatherings.startsAt));
  return Promise.all(gatherings.map(async (g) => ({ ...g, counts: await countsFor(db, g.id) })));
}

export async function getGathering(db: Db, id: string): Promise<Gathering | undefined> {
  const [g] = await db
    .select()
    .from(schema.gatherings)
    .where(eq(schema.gatherings.id, id))
    .limit(1);
  return g;
}

/** The next published gathering that hasn't started, for the public page. */
export async function nextPublicGathering(db: Db): Promise<Gathering | undefined> {
  const [g] = await db
    .select()
    .from(schema.gatherings)
    .where(
      and(
        eq(schema.gatherings.status, "published"),
        sql`${schema.gatherings.startsAt} > ${nowIso()}`,
      ),
    )
    .orderBy(asc(schema.gatherings.startsAt))
    .limit(1);
  return g;
}

export async function numberTaken(db: Db, number: number, exceptId?: string) {
  const [row] = await db
    .select({ id: schema.gatherings.id })
    .from(schema.gatherings)
    .where(eq(schema.gatherings.number, number))
    .limit(1);
  return Boolean(row && row.id !== exceptId);
}

export async function createGathering(db: Db, data: GatheringInput, createdBy: string) {
  const id = crypto.randomUUID();
  await db.insert(schema.gatherings).values({ id, ...data, createdBy });
  return id;
}

export async function updateGathering(db: Db, id: string, data: GatheringInput) {
  await db
    .update(schema.gatherings)
    .set({ ...data, updatedAt: nowIso() })
    .where(eq(schema.gatherings.id, id));
}

export async function listApplications(db: Db, gatheringId: string) {
  return db
    .select({
      id: schema.applications.id,
      name: schema.applications.name,
      phone: schema.people.phoneE164,
      status: schema.applications.status,
      occupation: schema.applications.occupation,
      filmingConsent: schema.applications.filmingConsent,
      language: schema.applications.language,
      createdAt: schema.applications.createdAt,
      confirmation: schema.applications.confirmation,
      offerExpiresAt: schema.applications.offerExpiresAt,
      endedReason: schema.applications.endedReason,
    })
    .from(schema.applications)
    .innerJoin(schema.people, eq(schema.people.id, schema.applications.personId))
    .where(eq(schema.applications.gatheringId, gatheringId))
    .orderBy(asc(schema.applications.createdAt), asc(schema.applications.id));
}

/** Private links expire 30 days after the gathering (ARCHITECTURE section 8). */
export function linkExpiry(startsAt: string): string {
  return new Date(Date.parse(startsAt) + 30 * 24 * 60 * 60 * 1000).toISOString();
}

/**
 * Makes a new private link for an application and stops the old one working.
 * Only the hash is stored, so the team can never look up an old link: they
 * issue a fresh one and send it.
 */
export async function reissueApplicationLink(
  db: Db,
  applicationId: string,
  startsAt: string,
  linkKey?: string,
) {
  const token = randomToken(32);
  await db.batch([
    db
      .update(schema.accessLinks)
      .set({ revokedAt: nowIso() })
      .where(
        and(
          eq(schema.accessLinks.scopeType, "application"),
          eq(schema.accessLinks.scopeId, applicationId),
          isNull(schema.accessLinks.revokedAt),
        ),
      ),
    db.insert(schema.accessLinks).values({
      id: crypto.randomUUID(),
      tokenHash: await sha256(token),
      tokenSealed: await seal(token, linkKey),
      scopeType: "application",
      scopeId: applicationId,
      expiresAt: linkExpiry(startsAt),
    }),
  ]);
  return token;
}

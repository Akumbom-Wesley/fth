import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { normalizePhone } from "~/common-ground/phone.server";
import { type Db, schema } from "~/db";
import { deleteMedia, mediaUrl } from "~/lib/media.server";
import { getTemplate } from "~/messages/queue.server";
import { renderMessage } from "~/messages/render";
import { deleteAllAssets } from "./assets.server";
import { uniqueGuestSlug } from "./guests.server";
import { firstName, OPEN_STAGES, type PastedRow, type Stage } from "./pipeline";
import { bamendaToday, type PrepInput, recordingWhen, stageAfterConfirm } from "./portal";
import { autoTick } from "./production.server";

const nowIso = () => new Date().toISOString();

async function logEvent(db: Db, guestId: string, event: string, actorId: string | null) {
  await db.insert(schema.guestEvents).values({ guestId, event, actorId });
}

/** "Saturday 6 December 2026" in the guest's language, for {date}. */
export function formatProposedDate(isoDay: string, language: "en" | "fr") {
  return new Intl.DateTimeFormat(language === "fr" ? "fr-FR" : "en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${isoDay}T00:00:00Z`));
}

/** Everyone on the board, with what the cards need. */
export async function boardGuests(db: Db) {
  const rows = await db
    .select({
      id: schema.guests.id,
      name: schema.guests.name,
      role: schema.guests.role,
      organisation: schema.guests.organisation,
      status: schema.guests.status,
      photoKey: schema.guests.photoKey,
      phone: schema.people.phoneE164,
      proposedDate: schema.guests.proposedDate,
      recordingDate: schema.guests.recordingDate,
      confirmedAt: schema.guests.confirmedAt,
      updatedAt: schema.guests.updatedAt,
      waiting: sql<number>`(SELECT count(*) FROM outbound_messages m
        WHERE m.guest_id = ${schema.guests.id} AND m.status IN ('queued', 'opened'))`,
      episodes: sql<number>`(SELECT count(*) FROM episodes e WHERE e.guest_id = ${schema.guests.id})`,
    })
    .from(schema.guests)
    .leftJoin(schema.people, eq(schema.people.id, schema.guests.personId))
    .orderBy(desc(schema.guests.updatedAt));
  return rows.map((g) => ({
    ...g,
    photo: g.photoKey ? mediaUrl(g.photoKey) : null,
    waiting: Number(g.waiting),
    canDelete: Number(g.episodes) === 0,
  }));
}

/** A guest's pipeline details, contact, history and messages, for the team. */
export async function guestPipeline(db: Db, id: string) {
  const [g] = await db
    .select({
      id: schema.guests.id,
      name: schema.guests.name,
      status: schema.guests.status,
      email: schema.guests.email,
      language: schema.guests.language,
      notes: schema.guests.notes,
      proposedDate: schema.guests.proposedDate,
      recordingDate: schema.guests.recordingDate,
      personId: schema.guests.personId,
      phone: schema.people.phoneE164,
    })
    .from(schema.guests)
    .leftJoin(schema.people, eq(schema.people.id, schema.guests.personId))
    .where(eq(schema.guests.id, id))
    .limit(1);
  if (!g) return null;
  const [events, messages] = await Promise.all([
    db
      .select({
        at: schema.guestEvents.at,
        event: schema.guestEvents.event,
        by: schema.teamMembers.name,
      })
      .from(schema.guestEvents)
      .leftJoin(schema.teamMembers, eq(schema.teamMembers.id, schema.guestEvents.actorId))
      .where(eq(schema.guestEvents.guestId, id))
      .orderBy(desc(schema.guestEvents.id)),
    db
      .select({
        createdAt: schema.outboundMessages.createdAt,
        status: schema.outboundMessages.status,
        label: schema.messageTemplates.label,
      })
      .from(schema.outboundMessages)
      .innerJoin(
        schema.messageTemplates,
        eq(schema.messageTemplates.key, schema.outboundMessages.templateKey),
      )
      .where(eq(schema.outboundMessages.guestId, id))
      .orderBy(desc(schema.outboundMessages.createdAt)),
  ]);
  return { ...g, events, messages };
}

/** Finds or creates the person behind a phone number. */
async function personFor(db: Db, name: string, e164: string, language: "en" | "fr") {
  await db
    .insert(schema.people)
    .values({ id: crypto.randomUUID(), name, phoneE164: e164, preferredLanguage: language })
    .onConflictDoNothing({ target: schema.people.phoneE164 });
  const [p] = await db
    .select({ id: schema.people.id })
    .from(schema.people)
    .where(eq(schema.people.phoneE164, e164))
    .limit(1);
  return p.id;
}

export async function guestByPhone(db: Db, e164: string) {
  const [g] = await db
    .select({ id: schema.guests.id, name: schema.guests.name, status: schema.guests.status })
    .from(schema.guests)
    .innerJoin(schema.people, eq(schema.people.id, schema.guests.personId))
    .where(eq(schema.people.phoneE164, e164))
    .limit(1);
  return g;
}

export async function createProspect(
  db: Db,
  input: {
    name: string;
    phone: string | null;
    role: string;
    language: "en" | "fr";
    email?: string;
    notes?: string;
  },
  actorId: string,
) {
  const id = crypto.randomUUID();
  const personId = input.phone
    ? await personFor(db, input.name, input.phone, input.language)
    : null;
  await db.insert(schema.guests).values({
    id,
    personId,
    name: input.name,
    role: input.role,
    language: input.language,
    email: input.email ?? "",
    notes: input.notes ?? "",
    status: "prospect",
    slug: await uniqueGuestSlug(db, input.name),
  });
  await logEvent(db, id, "created", actorId);
  return id;
}

export async function setStage(db: Db, id: string, stage: Stage, actorId: string | null) {
  const [current] = await db
    .select({ status: schema.guests.status, recordingDate: schema.guests.recordingDate })
    .from(schema.guests)
    .where(eq(schema.guests.id, id))
    .limit(1);
  if (!current || current.status === stage) return false;
  await db
    .update(schema.guests)
    .set({ status: stage, updatedAt: nowIso() })
    .where(eq(schema.guests.id, id));
  await logEvent(db, id, `status:${stage}`, actorId);
  // This week's production: recorded means the Sunday step is done.
  if (stage === "recorded") {
    const today = bamendaToday();
    const day =
      current.recordingDate && current.recordingDate <= today ? current.recordingDate : today;
    await autoTick(db, "record", id, day);
  }
  return true;
}

export async function updateContact(
  db: Db,
  id: string,
  input: {
    phone: string | null;
    email: string;
    language: "en" | "fr";
    notes: string;
    proposedDate: string | null;
    name: string;
  },
) {
  const personId = input.phone
    ? await personFor(db, input.name, input.phone, input.language)
    : null;
  await db
    .update(schema.guests)
    .set({
      personId,
      email: input.email,
      language: input.language,
      notes: input.notes,
      proposedDate: input.proposedDate,
      updatedAt: nowIso(),
    })
    .where(eq(schema.guests.id, id));
}

/**
 * Queues a request message for each guest (one batch if several). Guests
 * with no WhatsApp number, or with a request already waiting, are skipped.
 * Queued guests move to "Request sent".
 */
export async function queueGuestRequests(
  db: Db,
  opts: {
    guestIds: string[];
    templateKey: string;
    createdBy: string;
    batchLabel: string;
    /** Review requests and guest pages don't move the guest to "Request sent". */
    keepStage?: boolean;
    /** What goes in the guest's history. Default "request_queued". */
    event?: string;
    /** {date}: the proposed date (requests) or the recording date (guest page). */
    dateFrom?: "proposed" | "recording";
  },
) {
  const template = await getTemplate(db, opts.templateKey);
  if (!template || opts.guestIds.length === 0) return { queued: 0, skipped: opts.guestIds.length };
  const guests = await db
    .select({
      id: schema.guests.id,
      name: schema.guests.name,
      language: schema.guests.language,
      proposedDate: schema.guests.proposedDate,
      recordingDate: schema.guests.recordingDate,
      recordingTime: schema.guests.recordingTime,
      personId: schema.guests.personId,
    })
    .from(schema.guests)
    .where(inArray(schema.guests.id, opts.guestIds));
  const waiting = new Set(
    (
      await db
        .select({ guestId: schema.outboundMessages.guestId })
        .from(schema.outboundMessages)
        .where(
          and(
            inArray(schema.outboundMessages.guestId, opts.guestIds),
            inArray(schema.outboundMessages.status, ["queued", "opened"]),
          ),
        )
    ).map((w) => w.guestId),
  );
  const ready = guests.filter((g) => g.personId && !waiting.has(g.id));
  if (ready.length === 0) return { queued: 0, skipped: opts.guestIds.length };

  const batchId = ready.length > 1 ? crypto.randomUUID() : null;
  if (batchId) {
    await db.insert(schema.messageBatches).values({
      id: batchId,
      label: opts.batchLabel,
      templateKey: template.key,
      createdBy: opts.createdBy,
    });
  }
  for (const g of ready) {
    const body = renderMessage(g.language === "fr" ? template.bodyFr : template.bodyEn, {
      name: firstName(g.name),
      date:
        opts.dateFrom === "recording"
          ? g.recordingDate
            ? recordingWhen(g.recordingDate, g.recordingTime, g.language)
            : undefined
          : g.proposedDate
            ? formatProposedDate(g.proposedDate, g.language)
            : undefined,
    });
    await db.insert(schema.outboundMessages).values({
      id: crypto.randomUUID(),
      personId: g.personId as string,
      guestId: g.id,
      templateKey: template.key,
      templateVersion: template.version,
      language: g.language,
      body,
      batchId,
      createdBy: opts.createdBy,
    });
    await logEvent(db, g.id, opts.event ?? "request_queued", opts.createdBy);
    if (!opts.keepStage) await setStage(db, g.id, "request_sent", opts.createdBy);
  }
  return { queued: ready.length, skipped: opts.guestIds.length - ready.length };
}

// ---- Bulk requests -------------------------------------------------------

export type CheckedRow = PastedRow & {
  e164: string | null;
  /** Can't be sent: no name, wrong number, or repeated in the list. */
  blocked: string | null;
  /** Can be sent, but worth a look first. Unticked by default. */
  warning: string | null;
  existingId: string | null;
  preview: string;
};

/** Checks every pasted row and previews its message, without saving anything. */
export async function checkBulk(db: Db, rows: PastedRow[], templateKey: string) {
  const template = await getTemplate(db, templateKey);
  const seen = new Set<string>();
  const out: CheckedRow[] = [];
  for (const r of rows) {
    const phone = r.phone ? normalizePhone("CM", r.phone) : { ok: false as const };
    const e164 = phone.ok ? phone.e164 : null;
    let blocked: string | null = null;
    let warning: string | null = null;
    let existingId: string | null = null;
    if (!r.name) blocked = "No name.";
    else if (!e164) blocked = "That doesn't look like a WhatsApp number.";
    else if (seen.has(e164)) blocked = "This number is already higher up in the list.";
    if (e164) seen.add(e164);
    if (!blocked && e164) {
      const existing = await guestByPhone(db, e164);
      if (existing) {
        existingId = existing.id;
        if (OPEN_STAGES.includes(existing.status as Stage)) {
          warning = `Already in the pipeline as ${existing.name} (request open).`;
        } else if (existing.status === "declined") {
          warning = `${existing.name} declined before.`;
        } else if (existing.status === "released" || existing.status === "recorded") {
          warning = `${existing.name} has already been a guest.`;
        }
      }
    }
    const preview = template
      ? renderMessage(r.language === "fr" ? template.bodyFr : template.bodyEn, {
          name: firstName(r.name || "there"),
        })
      : "";
    out.push({ ...r, e164, blocked, warning, existingId, preview });
  }
  return out;
}

/** Creates or reuses each chosen guest, then queues their requests as one batch. */
export async function confirmBulk(
  db: Db,
  rows: CheckedRow[],
  opts: { templateKey: string; createdBy: string; batchLabel: string },
) {
  const ids: string[] = [];
  for (const r of rows) {
    if (r.blocked || !r.e164) continue;
    ids.push(
      r.existingId ??
        (await createProspect(
          db,
          { name: r.name, phone: r.e164, role: r.role, language: r.language },
          opts.createdBy,
        )),
    );
  }
  return queueGuestRequests(db, { guestIds: ids, ...opts });
}

// ---- Recording details and the guest page (Sprint 7) ----------------------

/** What the team fills in for the guest page. */
export async function guestPrep(db: Db, id: string) {
  const [g] = await db
    .select({
      recordingDate: schema.guests.recordingDate,
      recordingTime: schema.guests.recordingTime,
      venue: schema.guests.venue,
      venueMapUrl: schema.guests.venueMapUrl,
      bring: schema.guests.bring,
      brief: schema.guests.brief,
      questions: schema.guests.questions,
      shareQuestions: schema.guests.shareQuestions,
      confirmedAt: schema.guests.confirmedAt,
    })
    .from(schema.guests)
    .where(eq(schema.guests.id, id))
    .limit(1);
  return g ?? null;
}

/**
 * Saves the recording details. A new date or time clears the guest's
 * confirmation, so they confirm the new one.
 */
export async function savePrep(db: Db, id: string, input: PrepInput, actorId: string) {
  const before = await guestPrep(db, id);
  if (!before) return { moved: false };
  const moved =
    before.recordingDate !== input.recordingDate || before.recordingTime !== input.recordingTime;
  await db
    .update(schema.guests)
    .set({
      ...input,
      ...(moved ? { confirmedAt: null } : {}),
      updatedAt: nowIso(),
    })
    .where(eq(schema.guests.id, id));
  if (moved && input.recordingDate) await logEvent(db, id, "recording_set", actorId);
  return { moved };
}

/**
 * The guest tapped "I'll be there": their card moves to Booked (Scheduled),
 * from whichever column it was in. Tapping again only fixes the column.
 */
export async function confirmAttendance(db: Db, id: string) {
  const [g] = await db
    .select({ status: schema.guests.status, confirmedAt: schema.guests.confirmedAt })
    .from(schema.guests)
    .where(eq(schema.guests.id, id))
    .limit(1);
  if (!g) return false;
  if (!g.confirmedAt) {
    await db
      .update(schema.guests)
      .set({ confirmedAt: nowIso(), updatedAt: nowIso() })
      .where(eq(schema.guests.id, id));
    await logEvent(db, id, "guest_confirmed", null);
  }
  const next = stageAfterConfirm(g.status);
  if (next) await setStage(db, id, next, null);
  return true;
}

/**
 * Deletes a guest added by mistake, with their history, links, messages and
 * reviews. A guest with an episode can't be deleted: their episode needs them.
 */
export async function deleteGuest(db: Db, id: string) {
  const [g] = await db
    .select({ name: schema.guests.name, photoKey: schema.guests.photoKey })
    .from(schema.guests)
    .where(eq(schema.guests.id, id))
    .limit(1);
  if (!g) return { ok: false as const, reason: "missing" as const };
  const [ep] = await db
    .select({ id: schema.episodes.id })
    .from(schema.episodes)
    .where(eq(schema.episodes.guestId, id))
    .limit(1);
  if (ep) return { ok: false as const, reason: "has_episode" as const };
  await db
    .delete(schema.accessLinks)
    .where(and(eq(schema.accessLinks.scopeType, "guest"), eq(schema.accessLinks.scopeId, id)));
  await deleteAllAssets(db, id);
  await db.delete(schema.guests).where(eq(schema.guests.id, id));
  await deleteMedia(g.photoKey);
  return { ok: true as const, name: g.name };
}

/**
 * Confirmations and waitlist offers (ARCHITECTURE section 5.2, Sprint 3).
 *
 * Every change is a single conditional UPDATE, so two people acting at the
 * same moment can never both take the same place. The rules are plain SQL
 * so the same code runs on D1 and in the tests (node:sqlite).
 *
 * Functions return who needs a message; the caller queues them.
 */
type Param = string | number | null;

export type Sql = {
  run(sql: string, params?: Param[]): Promise<number>;
  all<T>(sql: string, params?: Param[]): Promise<T[]>;
};

export const OFFER_HOURS = 12;
export const CONFIRM_HOURS_BEFORE = 48;

export type Effects = { confirmRequests: string[]; offers: string[]; confirmed: string[] };
export const noEffects = (): Effects => ({ confirmRequests: [], offers: [], confirmed: [] });

/** A place counts as taken if someone has it or has been offered it. */
const TAKEN = `(t.status = 'seated' OR (t.status = 'waitlisted' AND t.offer_expires_at IS NOT NULL))`;

type Actor = { type: "applicant" | "team" | "system"; id?: string | null };

async function logEvent(db: Sql, applicationId: string, event: string, actor: Actor) {
  await db.run(
    "INSERT INTO application_events (application_id, event, actor_type, actor_id) VALUES (?, ?, ?, ?)",
    [applicationId, event, actor.type, actor.id ?? null],
  );
}

type GatheringRow = {
  id: string;
  status: string;
  starts_at: string;
  no_answer_policy: "hold" | "release";
  confirmations_started_at: string | null;
};

async function gathering(db: Sql, id: string) {
  const [g] = await db.all<GatheringRow>(
    `SELECT id, status, starts_at, no_answer_policy, confirmations_started_at
     FROM gatherings WHERE id = ?`,
    [id],
  );
  return g;
}

/** The "please confirm" deadline: the day before, at 18:00 Bamenda time. */
export function confirmDeadline(startsAt: string): Date {
  const local = new Date(Date.parse(startsAt) + 60 * 60 * 1000); // UTC+1
  return new Date(
    Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() - 1, 18, 0) -
      60 * 60 * 1000,
  );
}

/**
 * Offers free places to the waitlist, in order, until the gathering is full
 * or the waitlist runs out. Offers last 12 hours, or until the gathering
 * starts if that is sooner.
 */
export async function promote(db: Sql, gatheringId: string, now: Date): Promise<string[]> {
  const g = await gathering(db, gatheringId);
  if (g?.status !== "published" || Date.parse(g.starts_at) <= now.getTime()) return [];
  const expires = new Date(
    Math.min(now.getTime() + OFFER_HOURS * 3600_000, Date.parse(g.starts_at)),
  ).toISOString();
  const offered: string[] = [];
  for (let i = 0; i < 500; i++) {
    const rows = await db.all<{ id: string }>(
      `UPDATE applications SET offer_expires_at = ?, updated_at = ?
       WHERE id = (SELECT a.id FROM applications a
                   WHERE a.gathering_id = ? AND a.status = 'waitlisted' AND a.offer_expires_at IS NULL
                   ORDER BY a.created_at, a.id LIMIT 1)
         AND (SELECT COUNT(*) FROM applications t WHERE t.gathering_id = ? AND ${TAKEN})
             < (SELECT capacity FROM gatherings WHERE id = ?)
       RETURNING id`,
      [expires, now.toISOString(), gatheringId, gatheringId, gatheringId],
    );
    if (rows.length === 0) break;
    offered.push(rows[0].id);
    await logEvent(db, rows[0].id, "offered", { type: "system" });
  }
  return offered;
}

/** Asks everyone with a place to confirm. Safe to run more than once. */
export async function startConfirmations(
  db: Sql,
  gatheringId: string,
  now: Date,
  actor: Actor = { type: "system" },
): Promise<Effects> {
  const effects = noEffects();
  const rows = await db.all<{ id: string }>(
    `UPDATE applications SET confirmation = 'requested', confirmation_requested_at = ?, updated_at = ?
     WHERE gathering_id = ? AND status = 'seated' AND confirmation IS NULL
     RETURNING id`,
    [now.toISOString(), now.toISOString(), gatheringId],
  );
  await db.run(
    "UPDATE gatherings SET confirmations_started_at = ? WHERE id = ? AND confirmations_started_at IS NULL",
    [now.toISOString(), gatheringId],
  );
  for (const r of rows) {
    effects.confirmRequests.push(r.id);
    await logEvent(db, r.id, "asked_to_confirm", actor);
  }
  return effects;
}

type AppRow = {
  id: string;
  gathering_id: string;
  status: "seated" | "waitlisted" | "cancelled";
  confirmation: "requested" | "confirmed" | null;
  offer_expires_at: string | null;
};

async function application(db: Sql, id: string) {
  const [a] = await db.all<AppRow>(
    "SELECT id, gathering_id, status, confirmation, offer_expires_at FROM applications WHERE id = ?",
    [id],
  );
  return a;
}

export const hasActiveOffer = (a: Pick<AppRow, "status" | "offer_expires_at">, now: Date) =>
  a.status === "waitlisted" &&
  a.offer_expires_at !== null &&
  Date.parse(a.offer_expires_at) > now.getTime();

/**
 * The applicant answers on their private page.
 *   "coming": confirms a place, or accepts an offer.
 *   "cant":   gives up a place, declines an offer, or leaves the waitlist.
 */
export async function respond(
  db: Sql,
  applicationId: string,
  choice: "coming" | "cant",
  now: Date,
): Promise<{ ok: boolean; effects: Effects }> {
  const effects = noEffects();
  const a = await application(db, applicationId);
  if (!a) return { ok: false, effects };
  const at = now.toISOString();
  const me: Actor = { type: "applicant" };

  if (choice === "coming") {
    if (a.status === "seated" && a.confirmation !== "confirmed") {
      const n = await db.run(
        `UPDATE applications SET confirmation = 'confirmed', confirmed_at = ?, updated_at = ?
         WHERE id = ? AND status = 'seated' AND (confirmation IS NULL OR confirmation = 'requested')`,
        [at, at, a.id],
      );
      if (n === 0) return { ok: false, effects };
      await logEvent(db, a.id, "confirmed", me);
      effects.confirmed.push(a.id);
      return { ok: true, effects };
    }
    if (hasActiveOffer(a, now)) {
      const n = await db.run(
        `UPDATE applications SET status = 'seated', confirmation = 'confirmed', confirmed_at = ?,
           offer_expires_at = NULL, updated_at = ?
         WHERE id = ? AND status = 'waitlisted' AND offer_expires_at > ?`,
        [at, at, a.id, at],
      );
      if (n === 0) return { ok: false, effects };
      await logEvent(db, a.id, "accepted_offer", me);
      effects.confirmed.push(a.id);
      return { ok: true, effects };
    }
    return { ok: false, effects };
  }

  if (a.status === "cancelled") return { ok: false, effects };
  const wasOffered = hasActiveOffer(a, now);
  const reason = wasOffered ? "offer_declined" : "cant_come";
  const n = await db.run(
    `UPDATE applications SET status = 'cancelled', ended_reason = ?, ended_at = ?,
       offer_expires_at = NULL, updated_at = ?
     WHERE id = ? AND status IN ('seated', 'waitlisted')`,
    [reason, at, at, a.id],
  );
  if (n === 0) return { ok: false, effects };
  await logEvent(db, a.id, reason === "offer_declined" ? "declined_offer" : "cant_come", me);
  if (a.status === "seated" || wasOffered) {
    effects.offers.push(...(await promote(db, a.gathering_id, now)));
  }
  return { ok: true, effects };
}

/** Team actions from the application's page. */
export async function teamAction(
  db: Sql,
  applicationId: string,
  action: "cancel" | "confirm" | "offer",
  memberId: string,
  now: Date,
): Promise<{ ok: boolean; effects: Effects }> {
  const effects = noEffects();
  const a = await application(db, applicationId);
  if (!a) return { ok: false, effects };
  const at = now.toISOString();
  const team: Actor = { type: "team", id: memberId };

  if (action === "cancel") {
    const freesPlace = a.status === "seated" || hasActiveOffer(a, now);
    const n = await db.run(
      `UPDATE applications SET status = 'cancelled', ended_reason = 'team', ended_at = ?,
         offer_expires_at = NULL, updated_at = ?
       WHERE id = ? AND status IN ('seated', 'waitlisted')`,
      [at, at, a.id],
    );
    if (n === 0) return { ok: false, effects };
    await logEvent(db, a.id, "cancelled_by_team", team);
    if (freesPlace) effects.offers.push(...(await promote(db, a.gathering_id, now)));
    return { ok: true, effects };
  }

  if (action === "confirm") {
    const n = await db.run(
      `UPDATE applications SET confirmation = 'confirmed', confirmed_at = ?, updated_at = ?
       WHERE id = ? AND status = 'seated' AND (confirmation IS NULL OR confirmation = 'requested')`,
      [at, at, a.id],
    );
    if (n === 0) return { ok: false, effects };
    await logEvent(db, a.id, "confirmed_by_team", team);
    effects.confirmed.push(a.id);
    return { ok: true, effects };
  }

  // Offer a free place to this person, out of turn.
  const g = await gathering(db, a.gathering_id);
  if (!g) return { ok: false, effects };
  const expires = new Date(
    Math.min(now.getTime() + OFFER_HOURS * 3600_000, Date.parse(g.starts_at)),
  ).toISOString();
  const rows = await db.all<{ id: string }>(
    `UPDATE applications SET offer_expires_at = ?, updated_at = ?
     WHERE id = ? AND status = 'waitlisted' AND offer_expires_at IS NULL
       AND (SELECT COUNT(*) FROM applications t WHERE t.gathering_id = ? AND ${TAKEN})
           < (SELECT capacity FROM gatherings WHERE id = ?)
     RETURNING id`,
    [expires, at, a.id, a.gathering_id, a.gathering_id],
  );
  if (rows.length === 0) return { ok: false, effects };
  await logEvent(db, a.id, "offered_by_team", team);
  effects.offers.push(a.id);
  return { ok: true, effects };
}

/**
 * The hourly check, for every published gathering that hasn't started:
 *   1. 48 hours before: ask everyone with a place to confirm
 *   2. end offers nobody accepted in time
 *   3. after the deadline, if the gathering is set to "release": free the
 *      places of people who never answered
 *   4. offer any free places to the waitlist
 */
export async function hourlyCheck(db: Sql, now: Date): Promise<Map<string, Effects>> {
  const out = new Map<string, Effects>();
  const gatherings = await db.all<GatheringRow>(
    `SELECT id, status, starts_at, no_answer_policy, confirmations_started_at
     FROM gatherings WHERE status = 'published'`,
  );
  const at = now.toISOString();
  for (const g of gatherings) {
    const start = Date.parse(g.starts_at);
    if (start <= now.getTime()) continue;
    const effects = noEffects();

    if (!g.confirmations_started_at && now.getTime() >= start - CONFIRM_HOURS_BEFORE * 3600_000) {
      effects.confirmRequests.push(...(await startConfirmations(db, g.id, now)).confirmRequests);
    }

    const expired = await db.all<{ id: string }>(
      `UPDATE applications SET status = 'cancelled', ended_reason = 'offer_expired', ended_at = ?,
         offer_expires_at = NULL, updated_at = ?
       WHERE gathering_id = ? AND status = 'waitlisted' AND offer_expires_at IS NOT NULL
         AND offer_expires_at <= ?
       RETURNING id`,
      [at, at, g.id, at],
    );
    for (const r of expired) await logEvent(db, r.id, "offer_expired", { type: "system" });

    if (g.no_answer_policy === "release" && now >= confirmDeadline(g.starts_at)) {
      const released = await db.all<{ id: string }>(
        `UPDATE applications SET status = 'cancelled', ended_reason = 'no_answer', ended_at = ?,
           updated_at = ?
         WHERE gathering_id = ? AND status = 'seated' AND confirmation = 'requested'
         RETURNING id`,
        [at, at, g.id],
      );
      for (const r of released) await logEvent(db, r.id, "released_no_answer", { type: "system" });
    }

    effects.offers.push(...(await promote(db, g.id, now)));
    if (effects.confirmRequests.length || effects.offers.length) out.set(g.id, effects);
  }
  return out;
}

/** Runs the rules against D1. */
export function d1Sql(db: D1Database): Sql {
  return {
    async run(sql, params = []) {
      const r = await db
        .prepare(sql)
        .bind(...params)
        .run();
      return r.meta.changes ?? 0;
    },
    async all<T>(sql: string, params: Param[] = []) {
      const r = await db
        .prepare(sql)
        .bind(...params)
        .all<T>();
      return r.results;
    },
  };
}

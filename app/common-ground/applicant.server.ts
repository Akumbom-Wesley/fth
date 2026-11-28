import { randomToken, sha256 } from "~/auth/crypto";
import { seal } from "~/auth/seal";
import {
  applyStatements,
  type Outcome,
  outcomeStatement,
  readOutcome,
  type Statement,
  waitlistPositionStatement,
} from "./apply.server";
import type { ApplyData } from "./apply-form.server";
import { linkExpiry } from "./gatherings.server";
import { CONSENT_VERSION, GROUND_RULES_VERSION } from "./texts";

type D1 = Pick<D1Database, "prepare" | "batch">;

const prepare = (db: D1, s: Statement) => db.prepare(s.sql).bind(...s.params);

/**
 * Runs one application as a single D1 batch (one transaction), then reads
 * back what happened. On success it returns the private link's code, which
 * is shown once and never stored.
 */
export async function submitApplication(
  db: D1,
  input: ApplyData & {
    language: "en" | "fr";
    ipHash: string | null;
    startsAt: string;
    linkKey?: string;
  },
): Promise<{ outcome: Outcome; token: string | null }> {
  const token = randomToken(32);
  const applicationId = crypto.randomUUID();
  const statements = applyStatements({
    applicationId,
    personId: crypto.randomUUID(),
    linkId: crypto.randomUUID(),
    tokenHash: await sha256(token),
    tokenSealed: await seal(token, input.linkKey),
    gatheringId: input.gatheringId,
    name: input.name,
    phoneE164: input.phoneE164,
    occupation: input.occupation,
    filmingConsent: input.filmingConsent,
    consentVersion: CONSENT_VERSION,
    groundRulesVersion: GROUND_RULES_VERSION,
    language: input.language,
    ipHash: input.ipHash,
    linkExpiresAt: linkExpiry(input.startsAt),
  });
  await db.batch(statements.map((s) => prepare(db, s)));

  const row = await prepare(
    db,
    outcomeStatement(applicationId, input.gatheringId, input.phoneE164),
  ).first<{ status: string | null; existing: number }>();
  const outcome = readOutcome(row ?? { status: null, existing: 0 });
  const placed = outcome.kind === "seated" || outcome.kind === "waitlisted";
  return { outcome, token: placed ? token : null };
}

export type ApplicantView = {
  applicationId: string;
  name: string;
  phoneE164: string | null;
  status: "seated" | "waitlisted" | "cancelled";
  confirmation: "requested" | "confirmed" | null;
  offerExpiresAt: string | null;
  endedReason: "cant_come" | "no_answer" | "offer_declined" | "offer_expired" | "team" | null;
  position: number | null;
  filmingConsent: boolean;
  gathering: {
    id: string;
    whatsappGroupUrl: string;
    number: number;
    titleEn: string;
    titleFr: string;
    venue: string;
    startsAt: string;
  };
};

/**
 * Finds the application behind a private link. Only the code's hash is
 * stored, so the code itself is checked by hashing it. Revoked or expired
 * links count as not found.
 */
export async function findByToken(
  db: D1,
  token: string,
  now = new Date(),
): Promise<ApplicantView | null> {
  if (!/^[A-Za-z0-9_-]{20,100}$/.test(token)) return null;
  const hash = await sha256(token);
  const row = await db
    .prepare(
      `SELECT l.id AS link_id, l.expires_at, a.id, a.name, a.status, a.filming_consent, p.phone_e164,
              a.confirmation, a.offer_expires_at, a.ended_reason,
              g.id AS gathering_id, g.whatsapp_group_url, g.number, g.title_en, g.title_fr, g.venue, g.starts_at
       FROM access_links l
       JOIN applications a ON a.id = l.scope_id
       JOIN gatherings g ON g.id = a.gathering_id
       JOIN people p ON p.id = a.person_id
       WHERE l.token_hash = ? AND l.scope_type = 'application' AND l.revoked_at IS NULL`,
    )
    .bind(hash)
    .first<{
      link_id: string;
      expires_at: string | null;
      id: string;
      name: string;
      status: ApplicantView["status"];
      filming_consent: number;
      phone_e164: string | null;
      confirmation: ApplicantView["confirmation"];
      offer_expires_at: string | null;
      ended_reason: ApplicantView["endedReason"];
      gathering_id: string;
      whatsapp_group_url: string;
      number: number;
      title_en: string;
      title_fr: string;
      venue: string;
      starts_at: string;
    }>();
  if (!row) return null;
  if (row.expires_at && Date.parse(row.expires_at) <= now.getTime()) return null;

  let position: number | null = null;
  if (row.status === "waitlisted" && !row.offer_expires_at) {
    const p = await prepare(db, waitlistPositionStatement(row.id)).first<{ position: number }>();
    position = p?.position ?? null;
  }
  await db
    .prepare("UPDATE access_links SET last_used_at = ? WHERE id = ?")
    .bind(now.toISOString(), row.link_id)
    .run();

  return {
    applicationId: row.id,
    name: row.name,
    phoneE164: row.phone_e164,
    status: row.status,
    confirmation: row.confirmation,
    offerExpiresAt: row.offer_expires_at,
    endedReason: row.ended_reason,
    position,
    filmingConsent: row.filming_consent === 1,
    gathering: {
      id: row.gathering_id,
      whatsappGroupUrl: row.whatsapp_group_url,
      number: row.number,
      titleEn: row.title_en,
      titleFr: row.title_fr,
      venue: row.venue,
      startsAt: row.starts_at,
    },
  };
}

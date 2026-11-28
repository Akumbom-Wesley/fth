/**
 * Applying for a place (ARCHITECTURE section 5.1). Everything happens in one
 * batch, which D1 runs as a single transaction, one batch at a time:
 *
 *   1. find or create the person by phone number
 *   2. insert the application as "seated" if places are left, else
 *      "waitlisted" if the waitlist has room, else insert nothing (full).
 *      An existing application for the same person inserts nothing too.
 *   3. create the private link, only if step 2 inserted a row
 *
 * Someone offered a freed place (Sprint 3) holds it, so offers count as
 * taken places, not as waitlist spots.
 *
 * The statements are plain SQL so the same logic runs on D1 and in tests.
 */
export type Statement = { sql: string; params: (string | number | null)[] };

export type ApplyInput = {
  applicationId: string;
  personId: string;
  linkId: string;
  tokenHash: string;
  /** The code, encrypted with LINK_KEY (ADR 0016), or null without a key. */
  tokenSealed: string | null;
  gatheringId: string;
  name: string;
  phoneE164: string;
  occupation: "student" | "working" | "looking" | "other" | null;
  filmingConsent: boolean;
  consentVersion: string;
  groundRulesVersion: string;
  language: "en" | "fr";
  ipHash: string | null;
  linkExpiresAt: string | null;
};

export function applyStatements(i: ApplyInput): Statement[] {
  return [
    {
      sql: `INSERT INTO people (id, name, phone_e164, preferred_language)
            VALUES (?, ?, ?, ?)
            ON CONFLICT(phone_e164) DO UPDATE SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`,
      params: [i.personId, i.name, i.phoneE164, i.language],
    },
    {
      sql: `INSERT INTO applications
              (id, gathering_id, person_id, name, status, occupation, adult_confirmed,
               filming_consent, consent_version, ground_rules_version, language, ip_hash)
            SELECT ?, g.id, p.id, ?,
              CASE WHEN (SELECT COUNT(*) FROM applications a
                         WHERE a.gathering_id = g.id AND (a.status = 'seated'
                           OR (a.status = 'waitlisted' AND a.offer_expires_at IS NOT NULL))) < g.capacity
                   THEN 'seated' ELSE 'waitlisted' END,
              ?, 1, ?, ?, ?, ?, ?
            FROM gatherings g, people p
            WHERE g.id = ? AND p.phone_e164 = ?
              AND g.status = 'published'
              AND ( (SELECT COUNT(*) FROM applications a
                         WHERE a.gathering_id = g.id AND (a.status = 'seated'
                           OR (a.status = 'waitlisted' AND a.offer_expires_at IS NOT NULL))) < g.capacity
                 OR (SELECT COUNT(*) FROM applications a
                     WHERE a.gathering_id = g.id AND a.status = 'waitlisted'
                       AND a.offer_expires_at IS NULL) < g.waitlist_limit )
            ON CONFLICT(gathering_id, person_id) DO NOTHING`,
      params: [
        i.applicationId,
        i.name,
        i.occupation,
        i.filmingConsent ? 1 : 0,
        i.consentVersion,
        i.groundRulesVersion,
        i.language,
        i.ipHash,
        i.gatheringId,
        i.phoneE164,
      ],
    },
    {
      sql: `INSERT INTO access_links (id, token_hash, token_sealed, scope_type, scope_id, expires_at)
            SELECT ?, ?, ?, 'application', ?, ?
            WHERE EXISTS (SELECT 1 FROM applications WHERE id = ?)`,
      params: [
        i.linkId,
        i.tokenHash,
        i.tokenSealed,
        i.applicationId,
        i.linkExpiresAt,
        i.applicationId,
      ],
    },
  ];
}

/** Afterwards: what happened to this attempt. */
export const outcomeStatement = (applicationId: string, gatheringId: string, phone: string) => ({
  sql: `SELECT
          (SELECT status FROM applications WHERE id = ?) AS status,
          (SELECT COUNT(*) FROM applications a JOIN people p ON p.id = a.person_id
             WHERE a.gathering_id = ? AND p.phone_e164 = ?) AS existing`,
  params: [applicationId, gatheringId, phone],
});

export type Outcome =
  | { kind: "seated" | "waitlisted" }
  | { kind: "already_applied" }
  | { kind: "full" };

export function readOutcome(row: { status: string | null; existing: number }): Outcome {
  if (row.status === "seated" || row.status === "waitlisted") return { kind: row.status };
  if (row.existing > 0) return { kind: "already_applied" };
  return { kind: "full" };
}

/** Position on the waitlist: 1 for the earliest waitlisted application. */
export const waitlistPositionStatement = (applicationId: string): Statement => ({
  sql: `SELECT COUNT(*) AS position FROM applications a, applications me
        WHERE me.id = ? AND a.gathering_id = me.gathering_id AND a.status = 'waitlisted' AND a.offer_expires_at IS NULL
          AND (a.created_at < me.created_at OR (a.created_at = me.created_at AND a.id <= me.id))`,
  params: [applicationId],
});

import { and, desc, eq, inArray } from "drizzle-orm";
import { type Db, schema } from "~/db";
import { en, fr, type MessageKey, type TextOverrides } from "~/i18n";

/**
 * Editable website texts (Sprint 6). Drafts are seen only by team members
 * in preview; everyone else sees published texts, or the shipped wording.
 */
export const PREVIEW_COOKIE = "__Host-fth_preview";

const nowIso = () => new Date().toISOString();

export function wantsPreview(request: Request) {
  return (request.headers.get("Cookie") ?? "")
    .split(";")
    .some((c) => c.trim() === `${PREVIEW_COOKIE}=1`);
}

export function previewCookie(on: boolean) {
  return on
    ? `${PREVIEW_COOKIE}=1; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=7200`
    : `${PREVIEW_COOKIE}=; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=0`;
}

/** The edited texts for this page view: drafts in preview, else published. */
export async function loadTextOverrides(db: Db, preview: boolean): Promise<TextOverrides> {
  const rows = await db.select().from(schema.siteTexts);
  const out: TextOverrides = {};
  for (const r of rows) {
    const en = preview && r.hasDraft ? r.draftEn : r.publishedEn;
    const fr = preview && r.hasDraft ? r.draftFr : r.publishedFr;
    if (en || fr) out[r.key] = { en, fr };
  }
  return out;
}

export type TextState = {
  key: MessageKey;
  defaultEn: string;
  defaultFr: string;
  /** What the editor shows: the draft if there is one, else what's live. */
  en: string;
  fr: string;
  hasDraft: boolean;
  /** Live text differs from the shipped wording. */
  edited: boolean;
  publishedAt: string | null;
};

export async function textStates(db: Db, keys: MessageKey[]): Promise<TextState[]> {
  const rows = keys.length
    ? await db.select().from(schema.siteTexts).where(inArray(schema.siteTexts.key, keys))
    : [];
  const byKey = new Map(rows.map((r) => [r.key, r]));
  return keys.map((key) => {
    const r = byKey.get(key);
    const liveEn = r?.publishedEn ?? en[key];
    const liveFr = r?.publishedFr ?? fr[key];
    return {
      key,
      defaultEn: en[key],
      defaultFr: fr[key],
      en: r?.hasDraft ? (r.draftEn ?? en[key]) : liveEn,
      fr: r?.hasDraft ? (r.draftFr ?? fr[key]) : liveFr,
      hasDraft: Boolean(r?.hasDraft),
      edited: Boolean(r?.publishedEn || r?.publishedFr),
      publishedAt: r?.publishedAt ?? null,
    };
  });
}

/**
 * Saves what the team typed as drafts. Text equal to the shipped wording is
 * stored as "default" (NULL); a draft equal to what's live is dropped.
 */
export async function saveDrafts(
  db: Db,
  edits: { key: MessageKey; en: string; fr: string }[],
  memberId: string,
) {
  const keys = edits.map((e) => e.key);
  const rows = keys.length
    ? await db.select().from(schema.siteTexts).where(inArray(schema.siteTexts.key, keys))
    : [];
  const byKey = new Map(rows.map((r) => [r.key, r]));
  let changed = 0;
  for (const e of edits) {
    const draftEn = e.en === en[e.key] ? null : e.en;
    const draftFr = e.fr === fr[e.key] ? null : e.fr;
    const r = byKey.get(e.key);
    const same = (r?.publishedEn ?? null) === draftEn && (r?.publishedFr ?? null) === draftFr;
    const wasDraft = Boolean(r?.hasDraft);
    const sameAsDraft = wasDraft && r?.draftEn === draftEn && r?.draftFr === draftFr;
    if ((same && !wasDraft) || sameAsDraft) continue;
    changed += 1;
    const values = {
      hasDraft: !same,
      draftEn: same ? null : draftEn,
      draftFr: same ? null : draftFr,
      draftBy: memberId,
      draftAt: nowIso(),
    };
    await db
      .insert(schema.siteTexts)
      .values({ key: e.key, ...values })
      .onConflictDoUpdate({ target: schema.siteTexts.key, set: values });
  }
  return changed;
}

/** Puts every draft in these keys live, and remembers each publish. */
export async function publishDrafts(db: Db, keys: MessageKey[], memberId: string) {
  if (keys.length === 0) return 0;
  const drafts = await db
    .select()
    .from(schema.siteTexts)
    .where(and(inArray(schema.siteTexts.key, keys), eq(schema.siteTexts.hasDraft, true)));
  for (const d of drafts) {
    await db
      .update(schema.siteTexts)
      .set({
        publishedEn: d.draftEn,
        publishedFr: d.draftFr,
        publishedBy: memberId,
        publishedAt: nowIso(),
        hasDraft: false,
        draftEn: null,
        draftFr: null,
      })
      .where(eq(schema.siteTexts.key, d.key));
    await db
      .insert(schema.siteTextHistory)
      .values({ key: d.key, en: d.draftEn, fr: d.draftFr, publishedBy: memberId });
  }
  return drafts.length;
}

export async function discardDrafts(db: Db, keys: MessageKey[]) {
  if (keys.length === 0) return;
  await db
    .update(schema.siteTexts)
    .set({ hasDraft: false, draftEn: null, draftFr: null })
    .where(inArray(schema.siteTexts.key, keys));
}

/** Earlier published versions of one text, newest first. */
export async function textHistory(db: Db, key: string) {
  return db
    .select({
      id: schema.siteTextHistory.id,
      en: schema.siteTextHistory.en,
      fr: schema.siteTextHistory.fr,
      at: schema.siteTextHistory.publishedAt,
      by: schema.teamMembers.name,
    })
    .from(schema.siteTextHistory)
    .leftJoin(schema.teamMembers, eq(schema.teamMembers.id, schema.siteTextHistory.publishedBy))
    .where(eq(schema.siteTextHistory.key, key))
    .orderBy(desc(schema.siteTextHistory.id))
    .limit(10);
}

/** Brings an earlier version back as a draft (publish to put it live). */
export async function restoreVersion(db: Db, historyId: number, memberId: string) {
  const [h] = await db
    .select()
    .from(schema.siteTextHistory)
    .where(eq(schema.siteTextHistory.id, historyId))
    .limit(1);
  if (!h) return null;
  const values = {
    hasDraft: true,
    draftEn: h.en,
    draftFr: h.fr,
    draftBy: memberId,
    draftAt: nowIso(),
  };
  await db
    .insert(schema.siteTexts)
    .values({ key: h.key, ...values })
    .onConflictDoUpdate({ target: schema.siteTexts.key, set: values });
  return h.key;
}

/** Counts for the Website overview. */
export async function textCounts(db: Db) {
  const rows = await db
    .select({
      key: schema.siteTexts.key,
      hasDraft: schema.siteTexts.hasDraft,
      en: schema.siteTexts.publishedEn,
      fr: schema.siteTexts.publishedFr,
    })
    .from(schema.siteTexts);
  return rows;
}

import { desc, eq } from "drizzle-orm";
import { type Db, schema } from "~/db";
import { normalizeSettings, type SiteSettings } from "./settings";

/**
 * Site settings with a draft and a published version (Sprint 6), stored as
 * one JSON document. Team members in preview see the draft.
 */
const KEY = "site";
const nowIso = () => new Date().toISOString();

async function row(db: Db) {
  const [r] = await db
    .select()
    .from(schema.siteSettings)
    .where(eq(schema.siteSettings.key, KEY))
    .limit(1);
  return r;
}

const parse = (json: string | null | undefined) => {
  try {
    return normalizeSettings(json ? JSON.parse(json) : null);
  } catch {
    return normalizeSettings(null);
  }
};

/** What visitors see (or the draft, for a team member in preview). */
export async function loadSettings(db: Db, preview: boolean): Promise<SiteSettings> {
  const r = await row(db);
  return parse(preview && r?.hasDraft ? r.draftJson : r?.publishedJson);
}

/** What the editor shows: the draft if there is one, else what's live. */
export async function editableSettings(db: Db) {
  const r = await row(db);
  return {
    settings: parse(r?.hasDraft ? r.draftJson : r?.publishedJson),
    hasDraft: Boolean(r?.hasDraft),
    publishedAt: r?.publishedAt ?? null,
  };
}

export async function saveSettingsDraft(db: Db, settings: SiteSettings, memberId: string) {
  const values = {
    hasDraft: true,
    draftJson: JSON.stringify(normalizeSettings(settings)),
    draftBy: memberId,
    draftAt: nowIso(),
  };
  await db
    .insert(schema.siteSettings)
    .values({ key: KEY, ...values })
    .onConflictDoUpdate({ target: schema.siteSettings.key, set: values });
}

export async function publishSettings(db: Db, memberId: string) {
  const r = await row(db);
  if (!r?.hasDraft || !r.draftJson) return false;
  await db
    .update(schema.siteSettings)
    .set({
      publishedJson: r.draftJson,
      publishedBy: memberId,
      publishedAt: nowIso(),
      hasDraft: false,
      draftJson: null,
    })
    .where(eq(schema.siteSettings.key, KEY));
  await db.insert(schema.siteSettingsHistory).values({ json: r.draftJson, publishedBy: memberId });
  return true;
}

export async function discardSettingsDraft(db: Db) {
  await db
    .update(schema.siteSettings)
    .set({ hasDraft: false, draftJson: null })
    .where(eq(schema.siteSettings.key, KEY));
}

export async function settingsHistory(db: Db) {
  return db
    .select({
      id: schema.siteSettingsHistory.id,
      at: schema.siteSettingsHistory.publishedAt,
      by: schema.teamMembers.name,
    })
    .from(schema.siteSettingsHistory)
    .leftJoin(schema.teamMembers, eq(schema.teamMembers.id, schema.siteSettingsHistory.publishedBy))
    .orderBy(desc(schema.siteSettingsHistory.id))
    .limit(10);
}

/** Brings an earlier published version back as the draft. */
export async function restoreSettings(db: Db, historyId: number, memberId: string) {
  const [h] = await db
    .select()
    .from(schema.siteSettingsHistory)
    .where(eq(schema.siteSettingsHistory.id, historyId))
    .limit(1);
  if (!h) return false;
  await saveSettingsDraft(db, parse(h.json), memberId);
  return true;
}

import { and, asc, desc, eq } from "drizzle-orm";
import { type Db, schema } from "~/db";
import { deleteMedia, mediaUrl, savePhoto } from "~/lib/media.server";
import type { AssetKind, Visibility } from "./portal";

/**
 * A guest's promo pack and session photos (Sprint 7, part B). Files live in
 * R2 (or the database when R2 is off), under guests/<id>/assets/.
 */

export async function guestAssets(db: Db, guestId: string) {
  const rows = await db
    .select({
      id: schema.guestAssets.id,
      kind: schema.guestAssets.kind,
      key: schema.guestAssets.mediaKey,
      sort: schema.guestAssets.sort,
    })
    .from(schema.guestAssets)
    .where(eq(schema.guestAssets.guestId, guestId))
    .orderBy(asc(schema.guestAssets.kind), asc(schema.guestAssets.sort));
  return rows.map((r) => ({ ...r, url: mediaUrl(r.key) }));
}

// Each upload is held in memory by the Worker (128 MB), so keep batches small.
export const MAX_FILES_PER_UPLOAD = 10;

/** Saves each image as the chosen kind, at the end of its group. */
export async function addAssets(
  db: Db,
  guest: { id: string; name: string },
  kind: AssetKind,
  files: File[],
  memberId: string,
) {
  const existing = await guestAssets(db, guest.id);
  let sort = Math.max(0, ...existing.filter((a) => a.kind === kind).map((a) => a.sort + 1));
  let added = 0;
  const errors: string[] = [];
  for (const file of files.slice(0, MAX_FILES_PER_UPLOAD)) {
    const saved = await savePhoto(`guests/${guest.id}/assets`, file, {
      label: `${kind}: ${guest.name}`,
      createdBy: memberId,
    });
    if (!saved.ok) {
      errors.push(`${file.name}: ${saved.error}`);
      continue;
    }
    await db.insert(schema.guestAssets).values({
      id: crypto.randomUUID(),
      guestId: guest.id,
      kind,
      mediaKey: saved.key,
      sort: sort++,
      createdBy: memberId,
    });
    added += 1;
  }
  if (files.length > MAX_FILES_PER_UPLOAD) {
    errors.push(`Only the first ${MAX_FILES_PER_UPLOAD} files were uploaded. Add the rest next.`);
  }
  return { added, errors };
}

export async function removeAsset(db: Db, guestId: string, assetId: string) {
  const [a] = await db
    .select({ key: schema.guestAssets.mediaKey })
    .from(schema.guestAssets)
    .where(and(eq(schema.guestAssets.id, assetId), eq(schema.guestAssets.guestId, guestId)))
    .limit(1);
  if (!a) return false;
  await db.delete(schema.guestAssets).where(eq(schema.guestAssets.id, assetId));
  await deleteMedia(a.key);
  return true;
}

/** Swaps an image with its neighbour in the same group. */
export async function moveAsset(db: Db, guestId: string, assetId: string, dir: "up" | "down") {
  const all = await guestAssets(db, guestId);
  const me = all.find((a) => a.id === assetId);
  if (!me) return;
  const group = all.filter((a) => a.kind === me.kind);
  const i = group.findIndex((a) => a.id === assetId);
  const other = group[dir === "up" ? i - 1 : i + 1];
  if (!other) return;
  // Renumber the group so equal sort values can't get stuck.
  const order = group.map((a) => a.id);
  [order[i], order[group.indexOf(other)]] = [other.id, me.id];
  for (const [n, id] of order.entries()) {
    await db.update(schema.guestAssets).set({ sort: n }).where(eq(schema.guestAssets.id, id));
  }
}

export async function saveAfterSettings(
  db: Db,
  guestId: string,
  input: { promoVisible: Visibility; photosVisible: Visibility; driveUrl: string },
) {
  await db
    .update(schema.guests)
    .set({ ...input, updatedAt: new Date().toISOString() })
    .where(eq(schema.guests.id, guestId));
}

/** Every stored file of a guest, for when the guest is deleted. */
export async function deleteAllAssets(db: Db, guestId: string) {
  const all = await guestAssets(db, guestId);
  for (const a of all) await deleteMedia(a.key);
}

/** The guest's latest episode, to know if it's published yet. */
export async function latestEpisodeOf(db: Db, guestId: string) {
  const [ep] = await db
    .select({ id: schema.episodes.id, status: schema.episodes.status })
    .from(schema.episodes)
    .where(eq(schema.episodes.guestId, guestId))
    .orderBy(desc(schema.episodes.number))
    .limit(1);
  return ep ?? null;
}

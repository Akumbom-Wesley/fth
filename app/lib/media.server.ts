import { env } from "cloudflare:workers";

/**
 * Uploaded images: guest photos, logos and site pictures.
 *
 *   - Cloudflare R2 (bound as MEDIA) when it is switched on: up to 8 MB.
 *   - Otherwise the database (media_files): up to 1.5 MB. Keys start "db/".
 *   - "public/..." keys are files that ship with the site.
 *
 * Every upload gets a new key, so browsers can cache images for a year.
 */
export function mediaBucket(): R2Bucket | null {
  return (env as unknown as { MEDIA?: R2Bucket }).MEDIA ?? null;
}

export const PHOTO_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
export const MAX_PHOTO_BYTES = 8 * 1024 * 1024;
export const MAX_DB_BYTES = 1.5 * 1024 * 1024;

/** The most one upload may be, depending on where it will be stored. */
export const maxUploadBytes = () => (mediaBucket() ? MAX_PHOTO_BYTES : MAX_DB_BYTES);

/** Checks the first bytes, so a renamed file can't pretend to be a photo. */
function looksLikeImage(bytes: Uint8Array, type: string) {
  const starts = (...sig: number[]) => sig.every((b, i) => bytes[i] === b);
  if (type === "image/jpeg") return starts(0xff, 0xd8, 0xff);
  if (type === "image/png") return starts(0x89, 0x50, 0x4e, 0x47);
  if (type === "image/webp") {
    return starts(0x52, 0x49, 0x46, 0x46) && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
  }
  return false;
}

export type SaveResult = { ok: true; key: string } | { ok: false; error: string };

export async function savePhoto(
  prefix: string,
  file: File,
  opts: { label?: string; createdBy?: string | null } = {},
): Promise<SaveResult> {
  const ext = PHOTO_TYPES[file.type];
  if (!ext) return { ok: false, error: "Use a JPG, PNG or WebP image." };
  const bucket = mediaBucket();
  const max = maxUploadBytes();
  if (file.size > max) {
    return {
      ok: false,
      error: `That image is over ${max / 1024 / 1024} MB. Make it smaller (for example save it as WebP or JPG at about 1500 pixels wide).`,
    };
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!looksLikeImage(bytes, file.type)) {
    return { ok: false, error: "That file doesn't look like an image." };
  }
  const id = crypto.randomUUID();
  if (bucket) {
    const key = `${prefix}/${id}.${ext}`;
    await bucket.put(key, bytes, { httpMetadata: { contentType: file.type } });
    return { ok: true, key };
  }
  await env.DB.prepare(
    "INSERT INTO media_files (id, label, content_type, size, bytes, created_by) VALUES (?, ?, ?, ?, ?, ?)",
  )
    .bind(
      id,
      (opts.label ?? "").slice(0, 120),
      file.type,
      bytes.byteLength,
      bytes,
      opts.createdBy ?? null,
    )
    .run();
  return { ok: true, key: `db/${id}.${ext}` };
}

const isBundled = (key: string) => key.startsWith("public/");
const dbId = (key: string) => /^db\/([0-9a-f-]{36})\.(jpg|png|webp)$/.exec(key)?.[1] ?? null;

/** Files that ship with the site (public/...) are never deleted from here. */
export async function deleteMedia(key: string | null | undefined) {
  if (!key || isBundled(key)) return;
  const id = dbId(key);
  if (id) {
    await env.DB.prepare("DELETE FROM media_files WHERE id = ?").bind(id).run();
    return;
  }
  await mediaBucket()?.delete(key);
}

/** Reads a stored image: database first for "db/" keys, else R2. */
export async function readMedia(
  key: string,
): Promise<{ body: BodyInit; type: string; etag?: string } | null> {
  const id = dbId(key);
  if (id) {
    const row = await env.DB.prepare("SELECT content_type, bytes FROM media_files WHERE id = ?")
      .bind(id)
      .first<{ content_type: string; bytes: ArrayBuffer | number[] }>();
    if (!row) return null;
    const bytes =
      row.bytes instanceof ArrayBuffer ? new Uint8Array(row.bytes) : Uint8Array.from(row.bytes);
    return { body: bytes, type: row.content_type, etag: `"${id}"` };
  }
  const object = await mediaBucket()?.get(key);
  if (!object) return null;
  return {
    body: object.body,
    type: object.httpMetadata?.contentType ?? "application/octet-stream",
    etag: object.httpEtag,
  };
}

/** Images in the database library, newest first (without their bytes). */
export async function listDbMedia() {
  const { results } = await env.DB.prepare(
    "SELECT id, label, content_type, size, created_at FROM media_files ORDER BY created_at DESC LIMIT 200",
  ).all<{ id: string; label: string; content_type: string; size: number; created_at: string }>();
  return results.map((r) => ({
    key: `db/${r.id}.${PHOTO_TYPES[r.content_type]}`,
    label: r.label,
    size: r.size,
    createdAt: r.created_at,
  }));
}

/**
 * Where a stored image lives: "public/images/guests/x.webp" ships with the
 * site and is served as /images/guests/x.webp; anything else from /media/.
 */
export const mediaUrl = (key: string) =>
  isBundled(key) ? `/${key.slice("public/".length)}` : `/media/${key}`;

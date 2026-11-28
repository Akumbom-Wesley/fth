import { env } from "cloudflare:workers";

/**
 * Uploaded images (guest photos now, site images in Sprint 6) live in
 * Cloudflare R2, bound as MEDIA. Files are served from /media/<key>.
 * Every upload gets a new key, so browsers can cache them for a year.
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

export async function savePhoto(prefix: string, file: File): Promise<SaveResult> {
  const bucket = mediaBucket();
  if (!bucket) {
    return {
      ok: false,
      error: "Photo uploads aren't switched on for this site yet (Cloudflare R2).",
    };
  }
  const ext = PHOTO_TYPES[file.type];
  if (!ext) return { ok: false, error: "Use a JPG, PNG or WebP photo." };
  if (file.size > MAX_PHOTO_BYTES) return { ok: false, error: "That photo is over 8 MB." };
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!looksLikeImage(bytes, file.type)) {
    return { ok: false, error: "That file doesn't look like a photo." };
  }
  const key = `${prefix}/${crypto.randomUUID()}.${ext}`;
  await bucket.put(key, bytes, { httpMetadata: { contentType: file.type } });
  return { ok: true, key };
}

/** Files that ship with the site (public/...) are never deleted from here. */
export async function deleteMedia(key: string | null | undefined) {
  const bucket = mediaBucket();
  if (bucket && key && !isBundled(key)) await bucket.delete(key);
}

/**
 * Where a stored image lives. "public/images/guests/x.webp" ships with the site and
 * is served as /images/guests/x.webp; anything else is in R2, served from /media/.
 */
const isBundled = (key: string) => key.startsWith("public/");
export const mediaUrl = (key: string) =>
  isBundled(key) ? `/${key.slice("public/".length)}` : `/media/${key}`;

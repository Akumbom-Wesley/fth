import { base64url } from "./crypto";

/**
 * Locks a private link's code with AES-GCM so the team can resend the same
 * link later (ADR 0016). The key is LINK_KEY, a Cloudflare secret: 32 random
 * bytes, base64url. A copy of the database alone can't unlock anything.
 *
 * Format: "v1.<iv>.<ciphertext>", all base64url.
 */
const PREFIX = "v1";

function fromBase64url(s: string): Uint8Array<ArrayBuffer> {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

async function importKey(keyB64: string): Promise<CryptoKey | null> {
  try {
    const raw = fromBase64url(keyB64);
    if (raw.length !== 32) return null;
    return await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
  } catch {
    return null;
  }
}

/** Returns null when there is no usable key; links then work as before. */
export async function seal(plain: string, keyB64: string | undefined): Promise<string | null> {
  if (!keyB64) return null;
  const key = await importKey(keyB64);
  if (!key) return null;
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    new TextEncoder().encode(plain),
  );
  return `${PREFIX}.${base64url(iv)}.${base64url(new Uint8Array(ct))}`;
}

/** Returns null if the value is missing, tampered with, or the key is wrong. */
export async function unseal(
  sealed: string | null,
  keyB64: string | undefined,
): Promise<string | null> {
  if (!sealed || !keyB64) return null;
  const [prefix, ivB64, ctB64] = sealed.split(".");
  if (prefix !== PREFIX || !ivB64 || !ctB64) return null;
  const key = await importKey(keyB64);
  if (!key) return null;
  try {
    const plain = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: fromBase64url(ivB64) },
      key,
      fromBase64url(ctB64),
    );
    return new TextDecoder().decode(plain);
  } catch {
    return null;
  }
}

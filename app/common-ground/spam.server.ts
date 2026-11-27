import { randomToken, sha256 } from "~/auth/crypto";

/**
 * Spam limit (Sprint 2, item 2.9): at most 5 applications per hour from one
 * connection. We never store the IP address itself, only a salted hash. The
 * salt is random, made once per database and kept in app_meta.
 */
export const MAX_PER_HOUR = 5;

type D1 = Pick<D1Database, "prepare">;

async function salt(db: D1): Promise<string> {
  await db
    .prepare("INSERT OR IGNORE INTO app_meta (key, value) VALUES ('ip_hash_salt', ?)")
    .bind(randomToken(32))
    .run();
  const row = await db
    .prepare("SELECT value FROM app_meta WHERE key = 'ip_hash_salt'")
    .first<{ value: string }>();
  return row?.value ?? "";
}

export async function ipHash(db: D1, ip: string | null): Promise<string | null> {
  if (!ip) return null;
  return sha256(`${await salt(db)}:${ip}`);
}

export async function tooManyFrom(db: D1, hash: string | null, now = new Date()) {
  if (!hash) return false;
  const since = new Date(now.getTime() - 60 * 60 * 1000).toISOString();
  const row = await db
    .prepare("SELECT COUNT(*) AS n FROM applications WHERE ip_hash = ? AND created_at > ?")
    .bind(hash, since)
    .first<{ n: number }>();
  return (row?.n ?? 0) >= MAX_PER_HOUR;
}

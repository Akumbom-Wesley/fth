import { and, desc, eq, sql } from "drizzle-orm";
import { randomToken, sha256 } from "~/auth/crypto";
import { seal } from "~/auth/seal";
import { type Db, schema } from "~/db";
import { mediaUrl } from "~/lib/media.server";
import type { ReviewInput } from "./reviews";
import { episodeLabel } from "./slug";

const nowIso = () => new Date().toISOString();

// ---- Guests' private review links ---------------------------------------

/** Makes sure a guest has a working review link (scope "guest"). */
export async function ensureGuestLink(db: Db, guestId: string, key: string | undefined) {
  const [existing] = await db
    .select({ id: schema.accessLinks.id, sealed: schema.accessLinks.tokenSealed })
    .from(schema.accessLinks)
    .where(
      and(
        eq(schema.accessLinks.scopeType, "guest"),
        eq(schema.accessLinks.scopeId, guestId),
        sql`${schema.accessLinks.revokedAt} IS NULL`,
      ),
    )
    .limit(1);
  // A link that can be unlocked again can be resent; otherwise make a new one.
  if (existing?.sealed) return;
  if (existing) {
    await db
      .update(schema.accessLinks)
      .set({ revokedAt: nowIso() })
      .where(eq(schema.accessLinks.id, existing.id));
  }
  const token = randomToken(32);
  await db.insert(schema.accessLinks).values({
    id: crypto.randomUUID(),
    tokenHash: await sha256(token),
    tokenSealed: await seal(token, key),
    scopeType: "guest",
    scopeId: guestId,
  });
}

/**
 * The guest behind a private link (their guest page): recording details,
 * their latest episode and any review.
 */
export async function guestByLinkToken(db: Db, token: string) {
  if (!/^[A-Za-z0-9_-]{20,100}$/.test(token)) return null;
  const [link] = await db
    .select({ id: schema.accessLinks.id, guestId: schema.accessLinks.scopeId })
    .from(schema.accessLinks)
    .where(
      and(
        eq(schema.accessLinks.tokenHash, await sha256(token)),
        eq(schema.accessLinks.scopeType, "guest"),
        sql`${schema.accessLinks.revokedAt} IS NULL`,
      ),
    )
    .limit(1);
  if (!link) return null;
  const [g] = await db
    .select({
      id: schema.guests.id,
      name: schema.guests.name,
      photoKey: schema.guests.photoKey,
      language: schema.guests.language,
      status: schema.guests.status,
      recordingDate: schema.guests.recordingDate,
      recordingTime: schema.guests.recordingTime,
      venue: schema.guests.venue,
      venueMapUrl: schema.guests.venueMapUrl,
      bring: schema.guests.bring,
      brief: schema.guests.brief,
      questions: schema.guests.questions,
      shareQuestions: schema.guests.shareQuestions,
      confirmedAt: schema.guests.confirmedAt,
      promoVisible: schema.guests.promoVisible,
      photosVisible: schema.guests.photosVisible,
      driveUrl: schema.guests.driveUrl,
    })
    .from(schema.guests)
    .where(eq(schema.guests.id, link.guestId))
    .limit(1);
  if (!g) return null;
  const [episode] = await db
    .select({
      id: schema.episodes.id,
      number: schema.episodes.number,
      title: schema.episodes.title,
      slug: schema.episodes.slug,
      status: schema.episodes.status,
      videoId: schema.episodes.youtubeVideoId,
    })
    .from(schema.episodes)
    .where(eq(schema.episodes.guestId, g.id))
    .orderBy(desc(schema.episodes.number))
    .limit(1);
  const [review] = episode
    ? await db
        .select()
        .from(schema.reviews)
        .where(and(eq(schema.reviews.guestId, g.id), eq(schema.reviews.episodeId, episode.id)))
        .limit(1)
    : [];
  await db
    .update(schema.accessLinks)
    .set({ lastUsedAt: nowIso() })
    .where(eq(schema.accessLinks.id, link.id));
  return {
    guest: { ...g, photo: g.photoKey ? mediaUrl(g.photoKey) : null },
    episode: episode ? { ...episode, label: episodeLabel(episode.number) } : null,
    review: review ?? null,
  };
}

/** Saves a guest's review. Sending again updates it and puts it back for approval. */
export async function saveGuestReview(
  db: Db,
  guestId: string,
  episodeId: string | null,
  data: ReviewInput,
  language: "en" | "fr",
  fallbackName: string,
) {
  const values = {
    source: "guest" as const,
    guestId,
    episodeId,
    displayName: data.displayName || fallbackName,
    rating: data.rating,
    body: data.body,
    privateNote: data.privateNote,
    showPhoto: data.showPhoto,
    language,
    status: "pending" as const,
    featured: false,
    updatedAt: nowIso(),
  };
  await db
    .insert(schema.reviews)
    .values({ id: crypto.randomUUID(), ...values })
    .onConflictDoUpdate({
      target: [schema.reviews.guestId, schema.reviews.episodeId],
      set: values,
    });
}

// ---- Listeners ------------------------------------------------------------

export const LISTENER_MAX_PER_HOUR = 3;

export async function tooManyReviewsFrom(db: Db, ipHash: string | null) {
  if (!ipHash) return false;
  const since = new Date(Date.now() - 3600_000).toISOString();
  const [row] = await db
    .select({ n: sql<number>`count(*)` })
    .from(schema.reviews)
    .where(and(eq(schema.reviews.ipHash, ipHash), sql`${schema.reviews.createdAt} > ${since}`));
  return Number(row?.n ?? 0) >= LISTENER_MAX_PER_HOUR;
}

export async function saveListenerReview(
  db: Db,
  episodeId: string,
  data: ReviewInput,
  language: "en" | "fr",
  ipHash: string | null,
) {
  await db.insert(schema.reviews).values({
    id: crypto.randomUUID(),
    source: "listener",
    episodeId,
    displayName: data.displayName,
    rating: data.rating,
    body: data.body,
    language,
    ipHash,
  });
}

// ---- Team ----------------------------------------------------------------

export async function reviewCounts(db: Db) {
  const rows = await db
    .select({ status: schema.reviews.status, n: sql<number>`count(*)` })
    .from(schema.reviews)
    .groupBy(schema.reviews.status);
  const get = (s: string) => Number(rows.find((r) => r.status === s)?.n ?? 0);
  return { pending: get("pending"), approved: get("approved"), hidden: get("hidden") };
}

export async function reviewsForTeam(db: Db, status: "pending" | "approved" | "hidden") {
  return db
    .select({
      id: schema.reviews.id,
      source: schema.reviews.source,
      displayName: schema.reviews.displayName,
      rating: schema.reviews.rating,
      body: schema.reviews.body,
      privateNote: schema.reviews.privateNote,
      showPhoto: schema.reviews.showPhoto,
      featured: schema.reviews.featured,
      createdAt: schema.reviews.createdAt,
      episodeNumber: schema.episodes.number,
      episodeTitle: schema.episodes.title,
      guestId: schema.reviews.guestId,
    })
    .from(schema.reviews)
    .leftJoin(schema.episodes, eq(schema.episodes.id, schema.reviews.episodeId))
    .where(eq(schema.reviews.status, status))
    .orderBy(desc(schema.reviews.createdAt));
}

export async function decideReview(
  db: Db,
  id: string,
  change: { status?: "approved" | "hidden" | "pending"; featured?: boolean },
  memberId: string,
) {
  const set: Partial<typeof schema.reviews.$inferInsert> = {
    decidedBy: memberId,
    decidedAt: nowIso(),
    updatedAt: nowIso(),
  };
  if (change.status) set.status = change.status;
  if (change.featured !== undefined) set.featured = change.featured;
  // Only approved reviews can be featured.
  if (change.status && change.status !== "approved") set.featured = false;
  await db.update(schema.reviews).set(set).where(eq(schema.reviews.id, id));
}

// ---- Website ---------------------------------------------------------------

const publicColumns = {
  id: schema.reviews.id,
  source: schema.reviews.source,
  displayName: schema.reviews.displayName,
  rating: schema.reviews.rating,
  body: schema.reviews.body,
  showPhoto: schema.reviews.showPhoto,
  photoKey: schema.guests.photoKey,
  guestRole: schema.guests.role,
  episodeNumber: schema.episodes.number,
  episodeSlug: schema.episodes.slug,
};

type PublicRow = {
  id: string;
  source: "guest" | "listener";
  displayName: string;
  rating: number;
  body: string;
  showPhoto: boolean;
  photoKey: string | null;
  guestRole: string | null;
  episodeNumber: number | null;
  episodeSlug: string | null;
};

const toPublic = (r: PublicRow) => ({
  id: r.id,
  source: r.source,
  name: r.displayName,
  rating: r.rating,
  body: r.body,
  role: r.source === "guest" ? (r.guestRole ?? "") : "",
  photo: r.source === "guest" && r.showPhoto && r.photoKey ? mediaUrl(r.photoKey) : null,
  episode: r.episodeNumber ? { label: episodeLabel(r.episodeNumber), slug: r.episodeSlug } : null,
});
export type PublicReview = ReturnType<typeof toPublic>;

function publicQuery(db: Db) {
  return db
    .select(publicColumns)
    .from(schema.reviews)
    .leftJoin(schema.guests, eq(schema.guests.id, schema.reviews.guestId))
    .leftJoin(schema.episodes, eq(schema.episodes.id, schema.reviews.episodeId));
}

export async function featuredReviews(db: Db) {
  const rows = await publicQuery(db)
    .where(and(eq(schema.reviews.status, "approved"), eq(schema.reviews.featured, true)))
    .orderBy(desc(schema.reviews.updatedAt))
    .limit(20);
  return rows.filter((r) => r.body).map(toPublic);
}

export async function episodeReviews(db: Db, episodeId: string) {
  const rows = await publicQuery(db)
    .where(and(eq(schema.reviews.status, "approved"), eq(schema.reviews.episodeId, episodeId)))
    .orderBy(sql`${schema.reviews.source} = 'guest' DESC`, desc(schema.reviews.createdAt));
  return rows.map(toPublic);
}

export async function guestOwnReview(db: Db, guestId: string) {
  const [row] = await publicQuery(db)
    .where(and(eq(schema.reviews.status, "approved"), eq(schema.reviews.guestId, guestId)))
    .orderBy(desc(schema.reviews.updatedAt))
    .limit(1);
  return row?.body ? toPublic(row) : null;
}

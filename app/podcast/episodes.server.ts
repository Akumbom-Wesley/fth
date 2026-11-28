import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { type Db, schema } from "~/db";
import type { EpisodeInput } from "./episode-form.server";
import { episodeSlug } from "./slug";
import { LONG_VIDEOS_FEED, parseFeed } from "./youtube";

const nowIso = () => new Date().toISOString();

/**
 * Reads the channel's full-length videos (never Shorts) and remembers them.
 * Runs with the hourly check, and from the team's Episodes page.
 */
export async function syncYouTube(db: Db): Promise<{ seen: number; added: number }> {
  const res = await fetch(LONG_VIDEOS_FEED, {
    headers: { "User-Agent": "FTH website" },
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`YouTube feed returned ${res.status}`);
  const videos = parseFeed(await res.text());
  if (videos.length === 0) return { seen: 0, added: 0 };

  const known = new Set(
    (await db.select({ id: schema.youtubeVideos.videoId }).from(schema.youtubeVideos)).map(
      (r) => r.id,
    ),
  );
  const statements = videos.map((v) =>
    db
      .insert(schema.youtubeVideos)
      .values(v)
      .onConflictDoUpdate({
        target: schema.youtubeVideos.videoId,
        set: { title: v.title, description: v.description, views: v.views, updatedAt: nowIso() },
      }),
  );
  await db.batch(statements as [(typeof statements)[number], ...typeof statements]);
  return { seen: videos.length, added: videos.filter((v) => !known.has(v.videoId)).length };
}

/** Videos the team hasn't turned into an episode or set aside yet. */
export async function newVideos(db: Db) {
  return db
    .select({
      videoId: schema.youtubeVideos.videoId,
      title: schema.youtubeVideos.title,
      publishedAt: schema.youtubeVideos.publishedAt,
      views: schema.youtubeVideos.views,
    })
    .from(schema.youtubeVideos)
    .leftJoin(schema.episodes, eq(schema.episodes.youtubeVideoId, schema.youtubeVideos.videoId))
    .where(and(eq(schema.youtubeVideos.dismissed, false), isNull(schema.episodes.id)))
    .orderBy(desc(schema.youtubeVideos.publishedAt));
}

export async function getVideo(db: Db, videoId: string) {
  const [v] = await db
    .select()
    .from(schema.youtubeVideos)
    .where(eq(schema.youtubeVideos.videoId, videoId))
    .limit(1);
  return v;
}

export async function dismissVideo(db: Db, videoId: string) {
  await db
    .update(schema.youtubeVideos)
    .set({ dismissed: true, updatedAt: nowIso() })
    .where(eq(schema.youtubeVideos.videoId, videoId));
}

const episodeColumns = {
  id: schema.episodes.id,
  number: schema.episodes.number,
  slug: schema.episodes.slug,
  title: schema.episodes.title,
  summaryEn: schema.episodes.summaryEn,
  summaryFr: schema.episodes.summaryFr,
  youtubeVideoId: schema.episodes.youtubeVideoId,
  releasedOn: schema.episodes.releasedOn,
  status: schema.episodes.status,
  guestId: schema.guests.id,
  guestName: schema.guests.name,
  guestRole: schema.guests.role,
  guestBioEn: schema.guests.bioEn,
  guestBioFr: schema.guests.bioFr,
  views: schema.youtubeVideos.views,
};

function episodesQuery(db: Db) {
  return db
    .select(episodeColumns)
    .from(schema.episodes)
    .leftJoin(schema.guests, eq(schema.guests.id, schema.episodes.guestId))
    .leftJoin(
      schema.youtubeVideos,
      eq(schema.youtubeVideos.videoId, schema.episodes.youtubeVideoId),
    );
}

export type EpisodeRow = Awaited<ReturnType<typeof listEpisodes>>[number];

export async function listEpisodes(db: Db) {
  return episodesQuery(db).orderBy(desc(schema.episodes.number));
}

export async function publishedEpisodes(db: Db, limit?: number) {
  const q = episodesQuery(db)
    .where(eq(schema.episodes.status, "published"))
    .orderBy(desc(schema.episodes.number));
  return limit ? q.limit(limit) : q;
}

export async function getEpisode(db: Db, id: string) {
  const [e] = await episodesQuery(db).where(eq(schema.episodes.id, id)).limit(1);
  return e;
}

export async function publishedEpisodeByNumber(db: Db, number: number) {
  const [e] = await episodesQuery(db)
    .where(and(eq(schema.episodes.number, number), eq(schema.episodes.status, "published")))
    .limit(1);
  return e;
}

/** The published episodes either side of this one, for "previous / next". */
export async function neighbours(db: Db, number: number) {
  const [prev] = await db
    .select({
      number: schema.episodes.number,
      slug: schema.episodes.slug,
      title: schema.episodes.title,
    })
    .from(schema.episodes)
    .where(and(eq(schema.episodes.status, "published"), sql`${schema.episodes.number} < ${number}`))
    .orderBy(desc(schema.episodes.number))
    .limit(1);
  const [next] = await db
    .select({
      number: schema.episodes.number,
      slug: schema.episodes.slug,
      title: schema.episodes.title,
    })
    .from(schema.episodes)
    .where(and(eq(schema.episodes.status, "published"), sql`${schema.episodes.number} > ${number}`))
    .orderBy(schema.episodes.number)
    .limit(1);
  return { prev, next };
}

export async function nextEpisodeNumber(db: Db) {
  const [row] = await db
    .select({ max: sql<number | null>`max(${schema.episodes.number})` })
    .from(schema.episodes);
  return Number(row?.max ?? 0) + 1;
}

/** Problems that need the database: a number or video already used. */
export async function conflicts(db: Db, data: EpisodeInput, exceptId?: string) {
  const errors: Partial<Record<"number" | "youtube", string>> = {};
  const [byNumber] = await db
    .select({ id: schema.episodes.id })
    .from(schema.episodes)
    .where(eq(schema.episodes.number, data.number))
    .limit(1);
  if (byNumber && byNumber.id !== exceptId)
    errors.number = `Episode ${data.number} already exists.`;
  if (data.youtube) {
    const [byVideo] = await db
      .select({ id: schema.episodes.id, number: schema.episodes.number })
      .from(schema.episodes)
      .where(eq(schema.episodes.youtubeVideoId, data.youtube))
      .limit(1);
    if (byVideo && byVideo.id !== exceptId) {
      errors.youtube = `That video is already episode ${byVideo.number}.`;
    }
  }
  return errors;
}

/** Creates or updates an episode and its guest in one batch. */
export async function saveEpisode(
  db: Db,
  data: EpisodeInput,
  opts: { id?: string; guestId?: string | null; createdBy: string },
) {
  const id = opts.id ?? crypto.randomUUID();
  const guestId = opts.guestId ?? crypto.randomUUID();
  const guest = {
    name: data.guestName,
    role: data.guestRole,
    bioEn: data.guestBioEn,
    bioFr: data.guestBioFr,
  };
  const episode = {
    number: data.number,
    slug: episodeSlug(data.number, data.title),
    title: data.title,
    guestId,
    summaryEn: data.summaryEn,
    summaryFr: data.summaryFr,
    youtubeVideoId: data.youtube,
    releasedOn: data.releasedOn,
    status: data.status,
  };
  await db.batch([
    opts.guestId
      ? db
          .update(schema.guests)
          .set({ ...guest, updatedAt: nowIso() })
          .where(eq(schema.guests.id, guestId))
      : db.insert(schema.guests).values({ id: guestId, ...guest }),
    opts.id
      ? db
          .update(schema.episodes)
          .set({ ...episode, updatedAt: nowIso() })
          .where(eq(schema.episodes.id, id))
      : db.insert(schema.episodes).values({ id, ...episode, createdBy: opts.createdBy }),
  ]);
  return id;
}

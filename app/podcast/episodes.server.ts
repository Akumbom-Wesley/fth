import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { type Db, schema } from "~/db";
import type { EpisodeInput } from "./episode-form.server";
import { nameKey } from "./guest-profile";
import { uniqueGuestSlug } from "./guests.server";
import { bamendaToday } from "./portal";
import { autoTick } from "./production.server";
import { episodeSlug } from "./slug";
import { LONG_VIDEOS_FEED, parseFeed, suggestFromVideo } from "./youtube";

const nowIso = () => new Date().toISOString();

/**
 * Reads the channel's full-length videos (never Shorts) and keeps the site
 * up to date (changed 28 Nov 2026: no manual step):
 *   - every new full-length video becomes a published episode, numbered in
 *     release order, with title, guest, summary and date taken from YouTube
 *   - episodes with no summary get one from their video's description
 * Videos the team set aside (the trailer) are skipped. The team edits or
 * hides episodes afterwards. Runs every hour, from "Check YouTube now", and
 * from public pages when the last check is old.
 */
export async function syncYouTube(
  db: Db,
  { timeoutMs = 10_000 }: { timeoutMs?: number } = {},
): Promise<{ seen: number; published: number }> {
  const res = await fetch(LONG_VIDEOS_FEED, {
    headers: { "User-Agent": "FTH website" },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`YouTube feed returned ${res.status}`);
  const videos = parseFeed(await res.text());
  await markSynced(db);
  if (videos.length === 0) return { seen: 0, published: 0 };

  const statements = videos.map((v) =>
    db
      .insert(schema.youtubeVideos)
      .values(v)
      .onConflictDoUpdate({
        target: schema.youtubeVideos.videoId,
        set: {
          title: v.title,
          description: v.description,
          views: v.views,
          publishedAt: v.publishedAt,
          updatedAt: nowIso(),
        },
      }),
  );
  await db.batch(statements as [(typeof statements)[number], ...typeof statements]);

  // Fill in summaries that are still empty (for example the first episodes).
  const empty = await db
    .select({
      id: schema.episodes.id,
      title: schema.youtubeVideos.title,
      description: schema.youtubeVideos.description,
      publishedAt: schema.youtubeVideos.publishedAt,
    })
    .from(schema.episodes)
    .innerJoin(
      schema.youtubeVideos,
      eq(schema.youtubeVideos.videoId, schema.episodes.youtubeVideoId),
    )
    .where(and(eq(schema.episodes.summaryEn, ""), sql`${schema.youtubeVideos.description} <> ''`));
  for (const e of empty) {
    await db
      .update(schema.episodes)
      .set({ summaryEn: suggestFromVideo(e).summaryEn, updatedAt: nowIso() })
      .where(eq(schema.episodes.id, e.id));
  }

  // New full-length videos become published episodes, oldest first.
  let published = 0;
  const fresh = (await newVideos(db)).reverse();
  for (const v of fresh) {
    const full = await getVideo(db, v.videoId);
    if (!full) continue;
    const s = suggestFromVideo(full);
    try {
      await saveEpisode(
        db,
        {
          number: await nextEpisodeNumber(db),
          title: s.title,
          guestName: s.guestName,
          guestRole: "",
          guestBioEn: "",
          guestBioFr: "",
          summaryEn: s.summaryEn,
          summaryFr: "",
          youtube: full.videoId,
          releasedOn: s.releasedOn,
          status: "published",
        },
        { createdBy: null },
      );
      published += 1;
    } catch (error) {
      // Another check got there first (same number or video). Skip it.
      console.error("auto-publish skipped", full.videoId, error);
    }
  }
  return { seen: videos.length, published };
}

const SYNC_KEY = "youtube_synced_at";

async function markSynced(db: Db) {
  await db
    .insert(schema.appMeta)
    .values({ key: SYNC_KEY, value: nowIso() })
    .onConflictDoUpdate({
      target: schema.appMeta.key,
      set: { value: nowIso(), updatedAt: nowIso() },
    });
}

/**
 * Public pages call this. If YouTube hasn't been checked for a while (for
 * example on a preview, which has no hourly job), check now, briefly.
 * Never throws: the page shows what it has.
 */
export async function syncIfStale(db: Db, maxAgeMs = 6 * 3600_000) {
  try {
    const [row] = await db
      .select({ value: schema.appMeta.value })
      .from(schema.appMeta)
      .where(eq(schema.appMeta.key, SYNC_KEY))
      .limit(1);
    if (row && Date.now() - Date.parse(row.value) < maxAgeMs) return;
    await syncYouTube(db, { timeoutMs: 4000 });
  } catch (error) {
    console.error("YouTube check from a public page failed", error);
  }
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

/**
 * A guest already on the board (added through the pipeline) with this name
 * and no episode yet. A new episode is attached to them instead of creating
 * a second guest with the same name.
 */
export async function boardGuestNamed(db: Db, name: string) {
  const key = nameKey(name);
  if (!key) return null;
  const rows = await db
    .select({
      id: schema.guests.id,
      name: schema.guests.name,
      status: schema.guests.status,
      role: schema.guests.role,
      bioEn: schema.guests.bioEn,
      bioFr: schema.guests.bioFr,
    })
    .from(schema.guests)
    .where(sql`NOT EXISTS (SELECT 1 FROM episodes e WHERE e.guest_id = ${schema.guests.id})`)
    .orderBy(desc(schema.guests.updatedAt));
  return rows.find((g) => nameKey(g.name) === key) ?? null;
}

/** Creates or updates an episode and its guest in one batch. */
export async function saveEpisode(
  db: Db,
  data: EpisodeInput,
  opts: { id?: string; guestId?: string | null; createdBy: string | null },
) {
  const id = opts.id ?? crypto.randomUUID();
  if (!opts.guestId && !opts.id) {
    const match = await boardGuestNamed(db, data.guestName);
    if (match) {
      await insertEpisodeFor(db, data, id, match, opts.createdBy);
      await tickRelease(db, data, match.id);
      return id;
    }
  }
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
      : db.insert(schema.guests).values({
          id: guestId,
          ...guest,
          slug: await uniqueGuestSlug(db, data.guestName),
          status: data.status === "published" ? "released" : "recorded",
        }),
    opts.id
      ? db
          .update(schema.episodes)
          .set({ ...episode, updatedAt: nowIso() })
          .where(eq(schema.episodes.id, id))
      : db.insert(schema.episodes).values({ id, ...episode, createdBy: opts.createdBy }),
  ]);
  await tickRelease(db, data, guestId);
  return id;
}

/** A published episode means this week's Friday step is done. */
async function tickRelease(db: Db, data: EpisodeInput, guestId: string) {
  if (data.status !== "published") return;
  const today = bamendaToday();
  const day = data.releasedOn && data.releasedOn <= today ? data.releasedOn : today;
  await autoTick(db, "release", guestId, day);
}

/**
 * A new episode for a guest already on the board. Their profile stays as
 * the team wrote it; empty role or bio is filled from the episode form.
 */
async function insertEpisodeFor(
  db: Db,
  data: EpisodeInput,
  id: string,
  g: { id: string; status: string; role: string; bioEn: string; bioFr: string },
  createdBy: string | null,
) {
  const status = data.status === "published" || g.status === "released" ? "released" : "recorded";
  await db.batch([
    db
      .update(schema.guests)
      .set({
        role: g.role || data.guestRole,
        bioEn: g.bioEn || data.guestBioEn,
        bioFr: g.bioFr || data.guestBioFr,
        status,
        updatedAt: nowIso(),
      })
      .where(eq(schema.guests.id, g.id)),
    db
      .insert(schema.guestEvents)
      .values({ guestId: g.id, event: `status:${status}`, actorId: createdBy }),
    db.insert(schema.episodes).values({
      id,
      number: data.number,
      slug: episodeSlug(data.number, data.title),
      title: data.title,
      guestId: g.id,
      summaryEn: data.summaryEn,
      summaryFr: data.summaryFr,
      youtubeVideoId: data.youtube,
      releasedOn: data.releasedOn,
      status: data.status,
      createdBy,
    }),
  ]);
  return id;
}

import { and, asc, desc, eq, like, sql } from "drizzle-orm";
import { type Db, schema } from "~/db";
import { mediaUrl } from "~/lib/media.server";
import { guestSlug, linkKind } from "./guest-profile";
import { thumbnailHdUrl, thumbnailUrl } from "./youtube";

const nowIso = () => new Date().toISOString();

/** A free address for a guest: "che-dilan-achidi", then "-2", "-3"... */
export async function uniqueGuestSlug(db: Db, name: string, exceptId?: string) {
  const base = guestSlug(name) || "guest";
  const taken = new Set(
    (
      await db
        .select({ id: schema.guests.id, slug: schema.guests.slug })
        .from(schema.guests)
        .where(like(schema.guests.slug, `${base}%`))
    )
      .filter((r) => r.id !== exceptId)
      .map((r) => r.slug),
  );
  if (!taken.has(base)) return base;
  for (let i = 2; ; i++) if (!taken.has(`${base}-${i}`)) return `${base}-${i}`;
}

export type GuestLink = {
  id: string;
  label: string;
  url: string;
  description: string;
  kind: ReturnType<typeof linkKind>;
};

async function linksFor(db: Db, guestId: string): Promise<GuestLink[]> {
  const rows = await db
    .select()
    .from(schema.guestLinks)
    .where(eq(schema.guestLinks.guestId, guestId))
    .orderBy(asc(schema.guestLinks.sort), asc(schema.guestLinks.createdAt));
  return rows.map((l) => ({
    id: l.id,
    label: l.label,
    url: l.url,
    description: l.description,
    kind: linkKind(l.url),
  }));
}

/** Guests with at least one published episode, newest episode first. */
export async function publicGuests(db: Db) {
  const rows = await db
    .select({
      id: schema.guests.id,
      slug: schema.guests.slug,
      name: schema.guests.name,
      role: schema.guests.role,
      organisation: schema.guests.organisation,
      photoKey: schema.guests.photoKey,
      latestNumber: sql<number>`max(${schema.episodes.number})`,
      videoId: sql<string>`(SELECT e2.youtube_video_id FROM episodes e2
        WHERE e2.guest_id = ${schema.guests.id} AND e2.status = 'published'
        ORDER BY e2.number DESC LIMIT 1)`,
      episodes: sql<number>`count(${schema.episodes.id})`,
    })
    .from(schema.guests)
    .innerJoin(
      schema.episodes,
      and(eq(schema.episodes.guestId, schema.guests.id), eq(schema.episodes.status, "published")),
    )
    .groupBy(schema.guests.id)
    .orderBy(desc(sql`max(${schema.episodes.number})`));
  return rows
    .filter((g) => g.slug)
    .map((g) => ({
      slug: g.slug as string,
      name: g.name,
      role: g.role,
      organisation: g.organisation,
      episodes: Number(g.episodes),
      photo: g.photoKey
        ? mediaUrl(g.photoKey)
        : g.videoId
          ? thumbnailUrl(g.videoId, "large")
          : null,
      hasPhoto: Boolean(g.photoKey),
    }));
}

/** One guest's public profile, with links and published episodes. */
export async function publicGuestBySlug(db: Db, slug: string) {
  const [g] = await db.select().from(schema.guests).where(eq(schema.guests.slug, slug)).limit(1);
  if (!g) return null;
  const episodes = await db
    .select({
      number: schema.episodes.number,
      slug: schema.episodes.slug,
      title: schema.episodes.title,
      videoId: schema.episodes.youtubeVideoId,
      releasedOn: schema.episodes.releasedOn,
    })
    .from(schema.episodes)
    .where(and(eq(schema.episodes.guestId, g.id), eq(schema.episodes.status, "published")))
    .orderBy(desc(schema.episodes.number));
  if (episodes.length === 0) return null;
  const firstVideo = episodes[0].videoId;
  return {
    guest: g,
    photo: g.photoKey ? mediaUrl(g.photoKey) : firstVideo ? thumbnailHdUrl(firstVideo) : null,
    hasPhoto: Boolean(g.photoKey),
    links: await linksFor(db, g.id),
    episodes,
  };
}

/** Links for a guest by id, for the episode page's guest box. */
export async function guestPublicBits(db: Db, guestId: string) {
  const [g] = await db
    .select({ slug: schema.guests.slug, photoKey: schema.guests.photoKey })
    .from(schema.guests)
    .where(eq(schema.guests.id, guestId))
    .limit(1);
  if (!g) return null;
  return {
    slug: g.slug,
    photo: g.photoKey ? mediaUrl(g.photoKey) : null,
    links: await linksFor(db, guestId),
  };
}

// ---- Team area ---------------------------------------------------------

export async function listGuestsForTeam(db: Db) {
  return db
    .select({
      id: schema.guests.id,
      name: schema.guests.name,
      role: schema.guests.role,
      organisation: schema.guests.organisation,
      slug: schema.guests.slug,
      photoKey: schema.guests.photoKey,
      episodes: sql<string>`group_concat(${schema.episodes.number})`,
      links: sql<number>`(SELECT count(*) FROM guest_links l WHERE l.guest_id = ${schema.guests.id})`,
    })
    .from(schema.guests)
    .leftJoin(schema.episodes, eq(schema.episodes.guestId, schema.guests.id))
    .groupBy(schema.guests.id)
    .orderBy(asc(schema.guests.name));
}

export async function guestForTeam(db: Db, id: string) {
  const [g] = await db.select().from(schema.guests).where(eq(schema.guests.id, id)).limit(1);
  if (!g) return null;
  return { guest: g, links: await linksFor(db, id) };
}

export type ProfileInput = {
  name: string;
  role: string;
  organisation: string;
  bioEn: string;
  bioFr: string;
  links: { label: string; url: string; description: string }[];
};

/** Saves the profile and replaces the links, in one batch. */
export async function saveGuestProfile(db: Db, id: string, input: ProfileInput) {
  const slug = await uniqueGuestSlug(db, input.name, id);
  const [current] = await db
    .select({ slug: schema.guests.slug })
    .from(schema.guests)
    .where(eq(schema.guests.id, id))
    .limit(1);
  await db.batch([
    db
      .update(schema.guests)
      .set({
        name: input.name,
        role: input.role,
        organisation: input.organisation,
        bioEn: input.bioEn,
        bioFr: input.bioFr,
        // Keep the address stable once it exists, so shared links keep working.
        slug: current?.slug ?? slug,
        updatedAt: nowIso(),
      })
      .where(eq(schema.guests.id, id)),
    db.delete(schema.guestLinks).where(eq(schema.guestLinks.guestId, id)),
    ...input.links.map((l, i) =>
      db.insert(schema.guestLinks).values({ id: crypto.randomUUID(), guestId: id, ...l, sort: i }),
    ),
  ]);
}

export async function setGuestPhoto(db: Db, id: string, key: string | null) {
  await db
    .update(schema.guests)
    .set({ photoKey: key, photoUpdatedAt: nowIso(), updatedAt: nowIso() })
    .where(eq(schema.guests.id, id));
}

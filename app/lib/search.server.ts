import { desc, eq, like, or, sql } from "drizzle-orm";
import { type Db, schema } from "~/db";
import { mediaUrl } from "~/lib/media.server";
import { STAGE_NAME } from "~/podcast/pipeline";
import { episodeLabel } from "~/podcast/slug";

/**
 * The team area's search: guests, episodes, gatherings and applicants.
 * Names and titles match anywhere; phone numbers match by their digits.
 */
export type SearchHit = { to: string; title: string; detail: string; photo?: string | null };
export type SearchResults = {
  guests: SearchHit[];
  episodes: SearchHit[];
  gatherings: SearchHit[];
  applicants: SearchHit[];
};

const LIMIT = 8;

export async function searchTeam(db: Db, raw: string): Promise<SearchResults> {
  const q = raw.trim().slice(0, 80);
  const empty = { guests: [], episodes: [], gatherings: [], applicants: [] };
  if (q.length < 2) return empty;
  const text = `%${q.replace(/[%_]/g, "")}%`;
  const digits = q.replace(/\D/g, "");
  const phone = digits.length >= 4 ? `%${digits}%` : null;
  const epNumber = /^(ep)?\s*0*(\d{1,4})$/i.exec(q)?.[2];

  const [guests, episodes, gatherings, applicants] = await Promise.all([
    db
      .select({
        id: schema.guests.id,
        name: schema.guests.name,
        role: schema.guests.role,
        organisation: schema.guests.organisation,
        status: schema.guests.status,
        photoKey: schema.guests.photoKey,
      })
      .from(schema.guests)
      .leftJoin(schema.people, eq(schema.people.id, schema.guests.personId))
      .where(
        or(
          like(schema.guests.name, text),
          like(schema.guests.organisation, text),
          like(schema.guests.role, text),
          phone ? like(schema.people.phoneE164, phone) : undefined,
        ),
      )
      .limit(LIMIT),
    db
      .select({
        id: schema.episodes.id,
        number: schema.episodes.number,
        title: schema.episodes.title,
        status: schema.episodes.status,
        guest: schema.guests.name,
      })
      .from(schema.episodes)
      .leftJoin(schema.guests, eq(schema.guests.id, schema.episodes.guestId))
      .where(
        or(
          like(schema.episodes.title, text),
          like(schema.guests.name, text),
          epNumber ? eq(schema.episodes.number, Number(epNumber)) : undefined,
        ),
      )
      .orderBy(desc(schema.episodes.number))
      .limit(LIMIT),
    db
      .select({
        id: schema.gatherings.id,
        number: schema.gatherings.number,
        title: schema.gatherings.titleEn,
        status: schema.gatherings.status,
      })
      .from(schema.gatherings)
      .where(
        or(
          like(schema.gatherings.titleEn, text),
          like(schema.gatherings.titleFr, text),
          like(schema.gatherings.venue, text),
          epNumber ? eq(schema.gatherings.number, Number(epNumber)) : undefined,
        ),
      )
      .orderBy(desc(schema.gatherings.number))
      .limit(LIMIT),
    db
      .select({
        id: schema.applications.id,
        name: schema.applications.name,
        status: schema.applications.status,
        number: schema.gatherings.number,
      })
      .from(schema.applications)
      .innerJoin(schema.people, eq(schema.people.id, schema.applications.personId))
      .innerJoin(schema.gatherings, eq(schema.gatherings.id, schema.applications.gatheringId))
      .where(
        or(
          like(schema.applications.name, text),
          phone ? like(schema.people.phoneE164, phone) : undefined,
        ),
      )
      .orderBy(desc(sql`${schema.applications.createdAt}`))
      .limit(LIMIT),
  ]);

  return {
    guests: guests.map((g) => ({
      to: `/admin/guests/${g.id}`,
      title: g.name,
      detail: [STAGE_NAME[g.status], g.role, g.organisation].filter(Boolean).join(" · "),
      photo: g.photoKey ? mediaUrl(g.photoKey) : null,
    })),
    episodes: episodes.map((e) => ({
      to: `/admin/episodes/${e.id}/edit`,
      title: `${episodeLabel(e.number)} · ${e.title}`,
      detail: [e.guest, e.status === "published" ? "Published" : "Draft"]
        .filter(Boolean)
        .join(" · "),
    })),
    gatherings: gatherings.map((g) => ({
      to: `/admin/gatherings/${g.id}`,
      title: `Common Ground #${g.number} · ${g.title}`,
      detail: g.status === "published" ? "Published" : g.status === "draft" ? "Draft" : "Cancelled",
    })),
    applicants: applicants.map((a) => ({
      to: `/admin/applications/${a.id}`,
      title: a.name,
      detail: `Common Ground #${a.number} · ${a.status === "seated" ? "Place" : a.status === "waitlisted" ? "Waitlist" : "Ended"}`,
    })),
  };
}

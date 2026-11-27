import type { Db } from "~/db";
import type { Locale } from "~/i18n";
import { countsFor, nextPublicGathering } from "./gatherings.server";
import { type GatheringState, gatheringState } from "./state";
import { formatBamendaDateTime } from "./time";

/** What the public sees about the next gathering, in one language. */
export type PublicGathering = {
  id: string;
  number: number;
  title: string;
  topic: string;
  prompts: string[];
  venue: string;
  when: string;
  opens: string;
  closes: string;
  capacity: number;
  placesLeft: number;
  state: GatheringState;
};

export async function publicGathering(db: Db, locale: Locale): Promise<PublicGathering | null> {
  const g = await nextPublicGathering(db);
  if (!g) return null;
  const counts = await countsFor(db, g.id);
  const fr = locale === "fr";
  return {
    id: g.id,
    number: g.number,
    title: fr ? g.titleFr : g.titleEn,
    topic: fr ? g.topicFr : g.topicEn,
    prompts: (fr ? g.promptsFr : g.promptsEn)
      .split("\n")
      .map((p) => p.trim())
      .filter(Boolean),
    venue: g.venue,
    when: formatBamendaDateTime(g.startsAt, locale),
    opens: formatBamendaDateTime(g.applicationsOpenAt, locale),
    closes: formatBamendaDateTime(g.applicationsCloseAt, locale),
    capacity: g.capacity,
    placesLeft: Math.max(0, g.capacity - counts.seated),
    state: gatheringState(g, counts),
  };
}

export function localeOf(lang: string | undefined): Locale {
  return lang === "fr" ? "fr" : "en";
}

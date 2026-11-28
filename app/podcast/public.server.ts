import type { Locale } from "~/i18n";
import type { EpisodeRow } from "./episodes.server";
import { episodeLabel } from "./slug";
import { thumbnailHdUrl, thumbnailUrl } from "./youtube";

/** What the public sees of an episode, in one language. */
export type PublicEpisode = {
  number: number;
  label: string;
  slug: string;
  title: string;
  guestName: string;
  guestRole: string;
  guestBio: string;
  summary: string[];
  videoId: string;
  topic: string;
  thumb: string;
  thumbLarge: string;
  thumbHd: string;
  released: string;
};

export function toPublicEpisode(e: EpisodeRow, locale: Locale): PublicEpisode {
  const fr = locale === "fr";
  const summary = (fr && e.summaryFr ? e.summaryFr : e.summaryEn)
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  const videoId = e.youtubeVideoId ?? "";
  return {
    number: e.number,
    label: episodeLabel(e.number),
    slug: e.slug,
    title: e.title,
    guestName: e.guestName ?? "",
    guestRole: e.guestRole ?? "",
    guestBio: (fr && e.guestBioFr ? e.guestBioFr : e.guestBioEn) ?? "",
    summary,
    videoId,
    topic: e.topic,
    thumb: thumbnailUrl(videoId),
    thumbLarge: thumbnailUrl(videoId, "large"),
    thumbHd: thumbnailHdUrl(videoId),
    released: e.releasedOn
      ? new Intl.DateTimeFormat(fr ? "fr-FR" : "en-GB", {
          day: "numeric",
          month: "long",
          year: "numeric",
          timeZone: "UTC",
        }).format(new Date(`${e.releasedOn}T00:00:00Z`))
      : "",
  };
}

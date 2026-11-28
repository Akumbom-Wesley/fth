/**
 * Reading FTH's YouTube channel without an API key (Sprint 4).
 *
 * We read the public feed of the channel's long-videos playlist. YouTube
 * names that playlist "UULF" + the channel ID without its "UC". It lists the
 * latest 15 full-length videos and never Shorts (decided 28 Nov 2026).
 */
export const CHANNEL_ID = "UCJrJ_BbEMLNDL-KbP42B9eA";
export const LONG_VIDEOS_FEED = `https://www.youtube.com/feeds/videos.xml?playlist_id=UULF${CHANNEL_ID.slice(2)}`;

export type FeedVideo = {
  videoId: string;
  title: string;
  description: string;
  publishedAt: string;
  views: number | null;
};

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
};

export function decodeXml(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (whole, code: string) => {
    if (code[0] === "#") {
      const n =
        code[1].toLowerCase() === "x" ? Number.parseInt(code.slice(2), 16) : Number(code.slice(1));
      return Number.isFinite(n) ? String.fromCodePoint(n) : whole;
    }
    return ENTITIES[code] ?? whole;
  });
}

const tag = (xml: string, name: string) => {
  const m = new RegExp(`<${name}>([\\s\\S]*?)</${name}>`).exec(xml);
  return m ? decodeXml(m[1].trim()) : "";
};

/** The videos in a YouTube Atom feed. Entries without an ID are skipped. */
export function parseFeed(xml: string): FeedVideo[] {
  const entries = xml.split("<entry>").slice(1);
  const videos: FeedVideo[] = [];
  for (const raw of entries) {
    const entry = raw.split("</entry>")[0];
    const videoId = tag(entry, "yt:videoId");
    if (!/^[A-Za-z0-9_-]{11}$/.test(videoId)) continue;
    const views = /<media:statistics views="(\d+)"/.exec(entry);
    const published = tag(entry, "published");
    videos.push({
      videoId,
      title: tag(entry, "title").slice(0, 300),
      description: tag(entry, "media:description").slice(0, 5000),
      publishedAt: Number.isNaN(Date.parse(published))
        ? new Date(0).toISOString()
        : new Date(published).toISOString(),
      views: views ? Number(views[1]) : null,
    });
  }
  return videos;
}

/** Accepts a video ID or any usual YouTube link, and returns the ID. */
export function videoIdFrom(input: string): string | null {
  const s = input.trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
  try {
    const url = new URL(s);
    const host = url.hostname.replace(/^www\.|^m\./, "");
    let id: string | null = null;
    if (host === "youtu.be") id = url.pathname.slice(1);
    else if (host === "youtube.com" || host === "youtube-nocookie.com") {
      id =
        url.searchParams.get("v") ??
        /^\/(?:embed|shorts|live|v)\/([^/?]+)/.exec(url.pathname)?.[1] ??
        null;
    }
    return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

/**
 * A starting point for the episode form from a video. FTH titles read
 * "Topic | Guest name", and descriptions end with the tagline and hashtags.
 */
export function suggestFromVideo(v: Pick<FeedVideo, "title" | "description" | "publishedAt">) {
  const [topic, ...rest] = v.title.split(" | ");
  // "Ryan King's Story of Staying Free" names the guest as Ryan King.
  const guestName = rest
    .join(" | ")
    .trim()
    .replace(/['’]s\s.*$/i, "")
    .trim();
  const summary = v.description
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter((p) => p && !p.startsWith("#") && !/^listen\. model\. grow\.?$/i.test(p))
    .join("\n\n");
  return {
    title: guestName ? topic.trim() : v.title.trim(),
    guestName,
    summaryEn: summary,
    releasedOn: v.publishedAt.slice(0, 10),
  };
}

/** Small (480 px, about 17 KB) for cards; large (640 px, about 55 KB) for the player. */
export const thumbnailUrl = (videoId: string, size: "small" | "large" = "small") =>
  `https://i.ytimg.com/vi/${videoId}/${size === "large" ? "sddefault" : "hqdefault"}.jpg`;
/** 1280 px (about 120 KB): only for the big player on wide screens, via srcset. */
export const thumbnailHdUrl = (videoId: string) =>
  `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`;
export const watchUrl = (videoId: string) => `https://www.youtube.com/watch?v=${videoId}`;
export const embedUrl = (videoId: string) =>
  `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`;

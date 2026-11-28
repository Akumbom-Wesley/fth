import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { episodeLabel, episodeSlug, numberFromSlug } from "./slug";
import { decodeXml, LONG_VIDEOS_FEED, parseFeed, suggestFromVideo, videoIdFrom } from "./youtube";

const feed = readFileSync(join(import.meta.dirname, "__fixtures__/feed.xml"), "utf8");

describe("YouTube feed", () => {
  it("reads the long-videos playlist, which never lists Shorts", () => {
    expect(LONG_VIDEOS_FEED).toBe(
      "https://www.youtube.com/feeds/videos.xml?playlist_id=UULFJrJ_BbEMLNDL-KbP42B9eA",
    );
  });

  it("reads videos from a real feed", () => {
    const [v] = parseFeed(feed);
    expect(v.videoId).toBe("worabFtisfQ");
    expect(v.title).toBe("The Making of a Founder | Che Dilan Achidi");
    expect(v.publishedAt).toBe("2026-11-27T17:00:33.000Z");
    expect(v.description).toContain("AFRIQ");
    expect(typeof v.views).toBe("number");
  });

  it("skips broken entries and decodes special characters", () => {
    expect(parseFeed("<feed><entry><title>x</title></entry></feed>")).toEqual([]);
    expect(decodeXml("Ryan King&#39;s &amp; &quot;more&quot; &#x2764;")).toBe(
      'Ryan King\'s & "more" ❤',
    );
  });

  it("suggests episode details from a video", () => {
    const [v] = parseFeed(feed);
    const s = suggestFromVideo(v);
    expect(s.title).toBe("The Making of a Founder");
    expect(s.guestName).toBe("Che Dilan Achidi");
    expect(s.releasedOn).toBe("2026-11-27");
    expect(s.summaryEn).toContain("Che Dilan Achidi, Founder of AFRIQ");
    expect(s.summaryEn).not.toContain("#FurtherThanHere");
    expect(s.summaryEn).not.toMatch(/Listen\. Model\. Grow\.$/);
  });
});

describe("video links", () => {
  it("accepts an ID or the usual links", () => {
    for (const input of [
      "worabFtisfQ",
      "https://www.youtube.com/watch?v=worabFtisfQ&t=10",
      "https://youtu.be/worabFtisfQ",
      "https://m.youtube.com/watch?v=worabFtisfQ",
      "https://www.youtube.com/embed/worabFtisfQ",
    ]) {
      expect(videoIdFrom(input), input).toBe("worabFtisfQ");
    }
  });

  it("rejects anything else", () => {
    expect(videoIdFrom("https://example.com/watch?v=worabFtisfQ")).toBeNull();
    expect(videoIdFrom("not a video")).toBeNull();
  });
});

describe("episode addresses", () => {
  it("puts the number first and keeps it readable", () => {
    expect(episodeSlug(5, "The Making of a Founder")).toBe("5-the-making-of-a-founder");
    expect(episodeSlug(2, "Forget Motivation. Build a Reading Habit!")).toBe(
      "2-forget-motivation-build-a-reading-habit",
    );
    expect(episodeSlug(3, "Créer ici, à Bamenda")).toBe("3-creer-ici-a-bamenda");
    expect(episodeSlug(4, "???")).toBe("4");
  });

  it("finds the number in an address", () => {
    expect(numberFromSlug("5-the-making-of-a-founder")).toBe(5);
    expect(numberFromSlug("5")).toBe(5);
    expect(numberFromSlug("five")).toBeNull();
    expect(episodeLabel(5)).toBe("EP05");
  });
});

describe("search engines", async () => {
  const { robots, sitemap } = await import("../lib/seo");

  it("keeps private pages out of search", () => {
    const r = robots("https://fth.example");
    for (const p of ["/admin", "/auth", "/a/", "/fr/a/"]) expect(r).toContain(`Disallow: ${p}`);
    expect(r).toContain("Sitemap: https://fth.example/sitemap.xml");
  });

  it("lists each page in English and French", () => {
    const xml = sitemap("https://fth.example", [{ path: "/episodes/5-x", lastmod: "2026-11-27" }]);
    expect(xml).toContain("<loc>https://fth.example/episodes/5-x</loc>");
    expect(xml).toContain("<loc>https://fth.example/fr/episodes/5-x</loc>");
    expect(xml).toContain("<lastmod>2026-11-27</lastmod>");
  });
});

describe("the first episodes", async () => {
  const { DatabaseSync } = await import("node:sqlite");
  const { readdirSync } = await import("node:fs");
  const { episodeSlug } = await import("./slug");

  it("are on the site from the first deploy, numbered in release order, without the trailer", () => {
    const db = new DatabaseSync(":memory:");
    const dir = join(import.meta.dirname, "../../migrations");
    for (const f of readdirSync(dir)
      .filter((x) => x.endsWith(".sql"))
      .sort()) {
      db.exec(readFileSync(join(dir, f), "utf8"));
    }
    const rows = db
      .prepare("SELECT number, slug, title, status, released_on FROM episodes ORDER BY number")
      .all() as {
      number: number;
      slug: string;
      title: string;
      status: string;
      released_on: string;
    }[];
    expect(rows.map((r) => r.number)).toEqual([1, 2, 3, 4, 5]);
    expect(rows.every((r) => r.status === "published")).toBe(true);
    expect([...rows].sort((a, b) => a.released_on.localeCompare(b.released_on))).toEqual(rows);
    for (const r of rows) expect(r.slug).toBe(episodeSlug(r.number, r.title));
    const trailer = db
      .prepare("SELECT dismissed FROM youtube_videos WHERE video_id = 'g50mOf7AyTc'")
      .get() as { dismissed: number };
    expect(trailer.dismissed).toBe(1);
  });
});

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

describe("guest names from titles", () => {
  it("stops at the guest's name", () => {
    const s = suggestFromVideo({
      title: "From Addiction To Freedom | Ryan King's Story of Staying Free",
      description: "",
      publishedAt: "2026-09-23T17:00:08.000Z",
    });
    expect(s.title).toBe("From Addiction To Freedom");
    expect(s.guestName).toBe("Ryan King");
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

describe("browsing episodes", async () => {
  const { browse, queryHref, readQuery } = await import("./browse");
  const ep = (number: number, title: string, guestName: string, topic: string) => ({
    number,
    title,
    guestName,
    guestRole: "",
    summary: [`Summary of ${title}`],
    topic,
  });
  const all = Array.from({ length: 8 }, (_, i) =>
    ep(
      i + 1,
      `Title ${i + 1}`,
      i === 2 ? "Fonguong Édrick" : `Guest ${i + 1}`,
      i % 2 ? "tech" : "growth",
    ),
  );
  const q = (s: string) => readQuery(new URLSearchParams(s));

  it("pages newest first, six at a time", () => {
    const p1 = browse(all, q(""));
    expect(p1.items.map((e) => e.number)).toEqual([8, 7, 6, 5, 4, 3]);
    expect(p1).toMatchObject({ page: 1, pages: 2, from: 1, to: 6, total: 8 });
    expect(browse(all, q("page=2")).items.map((e) => e.number)).toEqual([2, 1]);
    expect(browse(all, q("page=99")).page).toBe(2);
  });

  it("filters by topic, searches without accents, and sorts oldest first", () => {
    expect(browse(all, q("topic=tech")).items.every((e) => e.topic === "tech")).toBe(true);
    expect(browse(all, q("q=edrick")).items.map((e) => e.number)).toEqual([3]);
    expect(browse(all, q("sort=oldest")).items[0].number).toBe(1);
    expect(browse(all, q("q=nobody")).total).toBe(0);
  });

  it("ignores made-up values and builds clean links", () => {
    expect(q("topic=cooking&page=-3&sort=sideways")).toEqual({
      q: "",
      topic: "",
      sort: "newest",
      page: 1,
    });
    expect(queryHref("/episodes", q("topic=tech&page=2"), { page: 3 })).toBe(
      "/episodes?topic=tech&page=3",
    );
    expect(queryHref("/episodes", q("topic=tech&page=2"), { topic: "" })).toBe("/episodes");
  });
});

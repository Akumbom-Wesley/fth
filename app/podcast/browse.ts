import { isTopic, type Topic } from "./topics";

/** Search, topic filter, order and pages for /episodes. */
export const PAGE_SIZE = 6;

export type BrowseQuery = {
  q: string;
  topic: Topic | "";
  sort: "newest" | "oldest";
  page: number;
};

export function readQuery(params: URLSearchParams): BrowseQuery {
  const topic = params.get("topic") ?? "";
  const page = Number.parseInt(params.get("page") ?? "1", 10);
  return {
    q: (params.get("q") ?? "").trim().slice(0, 100),
    topic: isTopic(topic) ? topic : "",
    sort: params.get("sort") === "oldest" ? "oldest" : "newest",
    page: Number.isFinite(page) && page > 0 ? page : 1,
  };
}

type Searchable = {
  number: number;
  title: string;
  guestName: string;
  guestRole: string;
  summary: string[];
  topic: string;
};

const fold = (s: string) => s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase();

export function browse<T extends Searchable>(all: T[], query: BrowseQuery) {
  const words = fold(query.q).split(/\s+/).filter(Boolean);
  const matching = all
    .filter((e) => !query.topic || e.topic === query.topic)
    .filter((e) => {
      if (words.length === 0) return true;
      const text = fold([e.title, e.guestName, e.guestRole, ...e.summary].join(" "));
      return words.every((w) => text.includes(w));
    })
    .sort((a, b) => (query.sort === "oldest" ? a.number - b.number : b.number - a.number));

  const pages = Math.max(1, Math.ceil(matching.length / PAGE_SIZE));
  const page = Math.min(query.page, pages);
  const start = (page - 1) * PAGE_SIZE;
  return {
    items: matching.slice(start, start + PAGE_SIZE),
    total: matching.length,
    page,
    pages,
    from: matching.length === 0 ? 0 : start + 1,
    to: Math.min(start + PAGE_SIZE, matching.length),
  };
}

/** A link to the same list with some settings changed. Page resets unless set. */
export function queryHref(base: string, query: BrowseQuery, change: Partial<BrowseQuery>) {
  const next = { ...query, page: 1, ...change };
  const params = new URLSearchParams();
  if (next.q) params.set("q", next.q);
  if (next.topic) params.set("topic", next.topic);
  if (next.sort !== "newest") params.set("sort", next.sort);
  if (next.page > 1) params.set("page", String(next.page));
  const s = params.toString();
  return s ? `${base}?${s}` : base;
}

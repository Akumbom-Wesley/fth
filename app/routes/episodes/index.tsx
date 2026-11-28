import { ArrowLeft, ArrowRight, ArrowUpRight, Play, Search } from "lucide-react";
import { Form, Link } from "react-router";
import { localeOf } from "~/common-ground/public.server";
import { PlayDialog } from "~/components/podcast/play-dialog";
import { getDb } from "~/db";
import { localizePath, useLocale, useT } from "~/i18n";
import { pageMeta, siteOrigin } from "~/lib/meta";
import { revealDelay } from "~/lib/use-reveal";
import { cn } from "~/lib/utils";
import { type BrowseQuery, browse, queryHref, readQuery } from "~/podcast/browse";
import { publishedEpisodes, syncIfStale } from "~/podcast/episodes.server";
import { toPublicEpisode } from "~/podcast/public.server";
import { isTopic, TOPIC_LABEL, TOPICS } from "~/podcast/topics";
import { watchUrl } from "~/podcast/youtube";
import type { Route } from "./+types/index";

export const meta = ({ location, matches }: Route.MetaArgs) =>
  pageMeta(location.pathname, "episodes.metaTitle", "episodes.metaDescription", {
    origin: siteOrigin(matches),
  });

const NEW_FOR_DAYS = 30;

export async function loader({ params, request }: Route.LoaderArgs) {
  const locale = localeOf(params.lang);
  await syncIfStale(getDb());
  const now = Date.now();
  const all = (await publishedEpisodes(getDb())).map((e) => ({
    ...toPublicEpisode(e, locale),
    isNew:
      Boolean(e.releasedOn) &&
      now - Date.parse(`${e.releasedOn}T00:00:00Z`) < NEW_FOR_DAYS * 86400_000,
  }));
  const query = readQuery(new URL(request.url).searchParams);
  // Only offer topics that have at least one episode.
  const topics = TOPICS.filter((t) => all.some((e) => e.topic === t));
  return { query, topics, count: all.length, ...browse(all, query) };
}

const label = "text-xs font-semibold uppercase tracking-[0.18em]";

function Chip({
  to,
  active,
  children,
}: {
  to: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      to={to}
      preventScrollReset
      aria-current={active ? "true" : undefined}
      className={cn(
        "inline-flex h-9 shrink-0 items-center rounded-sm px-3.5 text-sm font-semibold transition-colors",
        active ? "bg-ink text-white" : "bg-surface-alt text-ink-muted hover:bg-line hover:text-ink",
      )}
    >
      {children}
    </Link>
  );
}

export default function Episodes({ loaderData }: Route.ComponentProps) {
  const t = useT();
  const locale = useLocale();
  const { query, topics, count, items, total, page, pages, from, to: last } = loaderData;
  const base = localizePath("/episodes", locale);
  const href = (change: Partial<BrowseQuery>) => queryHref(base, query, change);
  const ep = (slug: string) => localizePath(`/episodes/${slug}`, locale);
  const filtered = Boolean(query.q || query.topic);

  return (
    <>
      {/* Header band with search */}
      <section className="bg-stage text-white">
        <div className="mx-auto grid w-full max-w-page gap-8 px-5 py-12 sm:px-8 sm:py-16 lg:grid-cols-[1fr_auto] lg:items-end">
          <div className="animate-rise">
            <p className={`${label} text-brand-glow`}>Further Than Here</p>
            <h1 className="mt-3 text-5xl font-extralight tracking-[-0.04em] sm:text-7xl">
              {t("episodes.title")}
              <span className="ml-4 align-top text-2xl font-semibold text-white/50 sm:text-3xl">
                {count}
              </span>
            </h1>
            <p className="mt-3 max-w-xl text-white/70">{t("episodes.intro")}</p>
          </div>
          <Form
            method="get"
            role="search"
            preventScrollReset
            className="flex w-full animate-rise lg:w-[26rem]"
            style={{ animationDelay: "150ms" }}
          >
            {query.topic && <input type="hidden" name="topic" value={query.topic} />}
            {query.sort !== "newest" && <input type="hidden" name="sort" value={query.sort} />}
            <label htmlFor="q" className="sr-only">
              {t("episodes.searchLabel")}
            </label>
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-white/50"
                aria-hidden="true"
              />
              <input
                id="q"
                name="q"
                type="search"
                defaultValue={query.q}
                placeholder={t("episodes.searchPlaceholder")}
                className="h-12 w-full rounded-l-sm bg-white/10 pr-3 pl-10 text-white placeholder:text-white/50 outline-none ring-1 ring-white/15 ring-inset focus:ring-brand-glow"
              />
            </div>
            <button
              type="submit"
              className="h-12 rounded-r-sm bg-white px-5 font-semibold text-stage hover:bg-white/90"
            >
              {t("episodes.search")}
            </button>
          </Form>
        </div>
      </section>

      {/* Filters */}
      <div className="sticky top-0 z-20 border-b border-line bg-surface/90 backdrop-blur">
        <div className="mx-auto flex w-full max-w-page flex-wrap items-center justify-between gap-3 px-5 py-3 sm:px-8">
          <nav
            aria-label={t("episodes.searchLabel")}
            className="-mx-1 flex gap-2 overflow-x-auto px-1"
          >
            <Chip to={href({ topic: "" })} active={!query.topic}>
              {t("episodes.allTopics")}
            </Chip>
            {topics.map((topic) => (
              <Chip key={topic} to={href({ topic })} active={query.topic === topic}>
                {t(TOPIC_LABEL[topic])}
              </Chip>
            ))}
          </nav>
          <div className="flex items-center gap-4 text-sm">
            <span className="text-ink-muted">
              {t("episodes.showing", { from, to: last, total })}
            </span>
            <div className="flex rounded-sm bg-surface-alt p-0.5">
              {(["newest", "oldest"] as const).map((sort) => (
                <Link
                  key={sort}
                  to={href({ sort })}
                  preventScrollReset
                  aria-current={query.sort === sort ? "true" : undefined}
                  className={cn(
                    "inline-flex h-8 items-center rounded-sm px-3 font-semibold transition-colors",
                    query.sort === sort
                      ? "bg-surface text-ink shadow-sm"
                      : "text-ink-muted hover:text-ink",
                  )}
                >
                  {t(sort === "newest" ? "episodes.newest" : "episodes.oldest")}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto w-full max-w-page px-5 py-10 sm:px-8 sm:py-14">
        {items.length === 0 ? (
          <div className="rounded-sm bg-surface-alt px-6 py-16 text-center">
            <p className="text-lg">{count === 0 ? t("episodes.none") : t("episodes.noMatch")}</p>
            {filtered && (
              <Link
                to={base}
                className="mt-4 inline-block font-semibold text-brand hover:underline"
              >
                {t("episodes.clear")}
              </Link>
            )}
          </div>
        ) : (
          <ol className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((e, i) => (
              <li key={e.slug} className="reveal flex flex-col" style={revealDelay((i % 3) * 110)}>
                <div className="group relative overflow-hidden rounded-sm bg-surface-alt">
                  <img
                    src={e.thumbLarge}
                    srcSet={`${e.thumbLarge} 640w, ${e.thumbHd} 1280w`}
                    sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw"
                    alt=""
                    width={640}
                    height={360}
                    loading="lazy"
                    className="aspect-video w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                  />
                  <PlayDialog
                    videoId={e.videoId}
                    title={e.title}
                    href={ep(e.slug)}
                    className="absolute inset-0 flex items-end justify-start bg-gradient-to-t from-stage/70 via-transparent to-transparent p-4 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                  >
                    <span className="inline-flex h-10 items-center gap-2 rounded-sm bg-white px-4 text-sm font-semibold text-stage">
                      <Play className="size-3.5 fill-current" aria-hidden="true" />
                      {t("episodes.playShort")}
                      <span className="sr-only">: {e.title}</span>
                    </span>
                  </PlayDialog>
                </div>
                <p className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted">
                  <span className="text-ink">{e.label}</span>
                  {e.isNew && <span className="text-brand">{t("episodes.newRelease")}</span>}
                  {e.released && (
                    <span className="font-normal normal-case tracking-normal">{e.released}</span>
                  )}
                  {isTopic(e.topic) && (
                    <Link
                      to={href({ topic: e.topic })}
                      preventScrollReset
                      className="rounded-sm bg-brand-tint px-2 py-0.5 text-brand hover:bg-brand hover:text-white"
                    >
                      {t(TOPIC_LABEL[e.topic])}
                    </Link>
                  )}
                </p>
                <h2 className="mt-2 text-xl font-semibold leading-snug tracking-tight">
                  <Link to={ep(e.slug)} className="hover:text-brand">
                    {e.title}
                  </Link>
                </h2>
                <p className="mt-1 text-sm text-ink-muted">
                  {e.guestName}
                  {e.guestRole ? `, ${e.guestRole}` : ""}
                </p>
                {e.summary[0] && (
                  <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-ink-muted">
                    {e.summary[0]}
                  </p>
                )}
                <div className="mt-auto flex items-center gap-4 pt-4 text-sm font-semibold">
                  <Link
                    to={ep(e.slug)}
                    className="inline-flex items-center gap-1.5 text-ink hover:text-brand"
                  >
                    {t("episodes.open")}
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                  <a
                    href={watchUrl(e.videoId)}
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-ink-muted hover:text-ink"
                  >
                    YouTube
                    <ArrowUpRight className="size-3.5" aria-hidden="true" />
                  </a>
                </div>
              </li>
            ))}
          </ol>
        )}

        {/* Pages */}
        <nav
          aria-label={t("episodes.pagination")}
          className="mt-14 flex items-center justify-between gap-4 border-t border-line pt-6"
        >
          {page > 1 ? (
            <Link
              to={href({ page: page - 1 })}
              className="inline-flex h-10 items-center gap-2 rounded-sm px-3 text-sm font-semibold ring-1 ring-line ring-inset hover:ring-ink"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              {t("episodes.prevPage")}
            </Link>
          ) : (
            <span className="inline-flex h-10 items-center gap-2 px-3 text-sm font-semibold text-ink-muted/50">
              <ArrowLeft className="size-4" aria-hidden="true" />
              {t("episodes.prevPage")}
            </span>
          )}
          <ul className="flex items-center gap-1">
            {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
              <li key={n}>
                <Link
                  to={href({ page: n })}
                  aria-label={t("episodes.pageN", { page: n })}
                  aria-current={n === page ? "page" : undefined}
                  className={cn(
                    "inline-flex size-10 items-center justify-center rounded-sm text-sm font-semibold",
                    n === page
                      ? "bg-ink text-white"
                      : "text-ink-muted hover:bg-surface-alt hover:text-ink",
                  )}
                >
                  {n}
                </Link>
              </li>
            ))}
          </ul>
          {page < pages ? (
            <Link
              to={href({ page: page + 1 })}
              className="inline-flex h-10 items-center gap-2 rounded-sm px-3 text-sm font-semibold ring-1 ring-line ring-inset hover:ring-ink"
            >
              {t("episodes.nextPage")}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          ) : (
            <span className="inline-flex h-10 items-center gap-2 px-3 text-sm font-semibold text-ink-muted/50">
              {t("episodes.nextPage")}
              <ArrowRight className="size-4" aria-hidden="true" />
            </span>
          )}
        </nav>
      </div>
    </>
  );
}

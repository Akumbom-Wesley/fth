import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { data, Link, redirect } from "react-router";
import { localeOf } from "~/common-ground/public.server";
import { VideoPlayer } from "~/components/podcast/video-player";
import { getDb } from "~/db";
import { localizePath, useLocale, useT } from "~/i18n";
import { pageMeta, siteOrigin } from "~/lib/meta";
import { revealDelay } from "~/lib/use-reveal";
import { neighbours, publishedEpisodeByNumber } from "~/podcast/episodes.server";
import { toPublicEpisode } from "~/podcast/public.server";
import { episodeLabel, numberFromSlug } from "~/podcast/slug";
import { watchUrl } from "~/podcast/youtube";
import type { Route } from "./+types/episode";

export const meta = ({ location, matches, loaderData }: Route.MetaArgs) => {
  if (!loaderData) return [{ title: "Further Than Here" }];
  const e = loaderData.episode;
  return pageMeta(
    location.pathname,
    { text: `${e.title} | ${e.guestName} | Further Than Here` },
    { text: e.summary[0]?.slice(0, 200) ?? e.title },
    { origin: siteOrigin(matches), image: e.thumbLarge, type: "video.episode" },
  );
};

export async function loader({ params }: Route.LoaderArgs) {
  const locale = localeOf(params.lang);
  const number = numberFromSlug(params.slug);
  if (number === null) throw data(null, { status: 404 });
  const db = getDb();
  const row = await publishedEpisodeByNumber(db, number);
  if (!row) throw data(null, { status: 404 });
  // An old or shortened address still works, and moves to the current one.
  if (row.slug !== params.slug) {
    throw redirect(localizePath(`/episodes/${row.slug}`, locale), 301);
  }
  const { prev, next } = await neighbours(db, number);
  const nav = (n: typeof prev) =>
    n ? { slug: n.slug, title: n.title, label: episodeLabel(n.number) } : null;
  return { episode: toPublicEpisode(row, locale), prev: nav(prev), next: nav(next) };
}

export default function Episode({ loaderData }: Route.ComponentProps) {
  const t = useT();
  const locale = useLocale();
  const { episode: e, prev, next } = loaderData;
  const to = (path: string) => localizePath(path, locale);

  return (
    <article>
      <div className="bg-stage text-white">
        <div className="mx-auto w-full max-w-5xl px-5 pt-8 pb-12 sm:px-8 sm:pt-12 sm:pb-16">
          <Link
            to={to("/episodes")}
            className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-white/80 hover:text-white"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            {t("episodes.back")}
          </Link>
          <p className="mt-6 text-xs font-semibold uppercase tracking-[0.14em] text-white/70">
            {e.label}
            {e.released ? ` · ${e.released}` : ""}
          </p>
          <h1 className="mt-2 text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
            {e.title}
          </h1>
          <p className="mt-3 text-base text-white/80">
            {e.guestName}
            {e.guestRole ? `, ${e.guestRole}` : ""}
          </p>
          <div className="mt-8">
            <VideoPlayer videoId={e.videoId} title={e.title} thumb={e.thumbLarge} />
          </div>
          <p className="mt-3 text-sm text-white/60">
            {t("episodes.playHint")} {locale === "fr" ? t("episodes.englishNote") : ""}
          </p>
        </div>
      </div>

      <div className="mx-auto grid w-full max-w-5xl gap-12 px-5 py-12 sm:px-8 sm:py-16 lg:grid-cols-[2fr_1fr]">
        <div className="reveal max-w-prose">
          {e.summary.map((p) => (
            <p key={p} className="mb-5 text-base leading-relaxed text-ink">
              {p}
            </p>
          ))}
          <a
            href={watchUrl(e.videoId)}
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-2 font-semibold text-brand hover:underline"
          >
            {t("episodes.onYouTube")}
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </a>
        </div>

        {(e.guestBio || e.guestRole) && (
          <aside
            className="reveal h-fit rounded-xl border border-line bg-surface-alt p-6"
            style={revealDelay(150)}
          >
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">
              {t("episodes.aboutGuest", { name: e.guestName })}
            </h2>
            <p className="mt-3 text-base font-semibold">{e.guestName}</p>
            {e.guestRole && <p className="text-sm text-ink-muted">{e.guestRole}</p>}
            {e.guestBio && <p className="mt-4 text-ink-muted">{e.guestBio}</p>}
          </aside>
        )}
      </div>

      {(prev || next) && (
        <nav
          aria-label={t("episodes.title")}
          className="mx-auto grid w-full max-w-5xl gap-4 border-t border-line px-5 py-10 sm:grid-cols-2 sm:px-8"
        >
          {prev ? (
            <Link to={to(`/episodes/${prev.slug}`)} className="group block rounded-lg py-2">
              <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">
                <ArrowLeft className="size-4" aria-hidden="true" />
                {t("episodes.previous")} · {prev.label}
              </span>
              <span className="mt-1 block font-semibold group-hover:text-brand">{prev.title}</span>
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link
              to={to(`/episodes/${next.slug}`)}
              className="group block rounded-lg py-2 sm:text-right"
            >
              <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted sm:justify-end">
                {t("episodes.next")} · {next.label}
                <ArrowRight className="size-4" aria-hidden="true" />
              </span>
              <span className="mt-1 block font-semibold group-hover:text-brand">{next.title}</span>
            </Link>
          )}
        </nav>
      )}
    </article>
  );
}

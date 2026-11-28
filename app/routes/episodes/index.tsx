import { ArrowUpRight, Play } from "lucide-react";
import { Link } from "react-router";
import { localeOf } from "~/common-ground/public.server";
import { PlayDialog } from "~/components/podcast/play-dialog";
import { getDb } from "~/db";
import { localizePath, useLocale, useT } from "~/i18n";
import { pageMeta, siteOrigin } from "~/lib/meta";
import { publishedEpisodes, syncIfStale } from "~/podcast/episodes.server";
import { toPublicEpisode } from "~/podcast/public.server";
import { watchUrl } from "~/podcast/youtube";
import type { Route } from "./+types/index";

export const meta = ({ location, matches }: Route.MetaArgs) =>
  pageMeta(location.pathname, "episodes.metaTitle", "episodes.metaDescription", {
    origin: siteOrigin(matches),
  });

const NEW_FOR_DAYS = 30;

export async function loader({ params }: Route.LoaderArgs) {
  const locale = localeOf(params.lang);
  await syncIfStale(getDb());
  const rows = await publishedEpisodes(getDb());
  const now = Date.now();
  return {
    episodes: rows.map((e) => ({
      ...toPublicEpisode(e, locale),
      isNew:
        Boolean(e.releasedOn) &&
        now - Date.parse(`${e.releasedOn}T00:00:00Z`) < NEW_FOR_DAYS * 86400_000,
    })),
  };
}

export default function Episodes({ loaderData }: Route.ComponentProps) {
  const t = useT();
  const locale = useLocale();
  const { episodes } = loaderData;
  const to = (path: string) => localizePath(path, locale);

  return (
    <div className="mx-auto w-full max-w-page px-5 py-16 sm:px-8 sm:py-24">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-10">
        <div>
          <h1 className="text-5xl font-light tracking-[-0.04em] sm:text-7xl">
            {t("episodes.title")}
          </h1>
          <p className="mt-4 max-w-xl text-lg text-ink-muted">{t("episodes.intro")}</p>
        </div>
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-ink-muted">
          {t("episodes.count", { count: episodes.length })}
        </p>
      </header>

      {episodes.length === 0 ? (
        <p className="mt-10 text-ink-muted">{t("episodes.none")}</p>
      ) : (
        <ol className="divide-y divide-line">
          {episodes.map((e) => (
            <li
              key={e.slug}
              className="reveal grid gap-6 py-10 sm:py-12 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-12"
            >
              <Link
                to={to(`/episodes/${e.slug}`)}
                className="group block overflow-hidden rounded-sm bg-surface-alt"
                tabIndex={-1}
                aria-hidden="true"
              >
                <img
                  src={e.thumbLarge}
                  srcSet={`${e.thumbLarge} 640w, ${e.thumbHd} 1280w`}
                  sizes="(min-width: 768px) 40vw, 100vw"
                  alt=""
                  width={640}
                  height={360}
                  loading="lazy"
                  className="aspect-video w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                />
              </Link>
              <div className="flex flex-col justify-center">
                <p className="flex flex-wrap items-center gap-x-2 text-sm text-ink-muted">
                  <span className="font-semibold text-ink">{e.label}</span>
                  {e.isNew && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-brand">{t("episodes.newRelease")}</span>
                    </>
                  )}
                  {e.released && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{e.released}</span>
                    </>
                  )}
                </p>
                <h2 className="mt-3 text-3xl font-light leading-tight tracking-[-0.03em] sm:text-4xl">
                  <Link to={to(`/episodes/${e.slug}`)} className="hover:text-brand">
                    {e.title}
                  </Link>
                </h2>
                <p className="mt-2 font-semibold">
                  {e.guestName}
                  {e.guestRole && (
                    <span className="font-normal text-ink-muted">, {e.guestRole}</span>
                  )}
                </p>
                {e.summary[0] && (
                  <p className="mt-4 line-clamp-3 max-w-2xl text-ink-muted">{e.summary[0]}</p>
                )}
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <PlayDialog
                    videoId={e.videoId}
                    title={e.title}
                    href={to(`/episodes/${e.slug}`)}
                    className="inline-flex h-11 items-center gap-2 rounded-sm bg-ink px-5 text-sm font-semibold text-white transition-colors hover:bg-brand"
                  >
                    <Play className="size-4 fill-current" aria-hidden="true" />
                    {t("episodes.playShort")}
                  </PlayDialog>
                  <a
                    href={watchUrl(e.videoId)}
                    rel="noopener noreferrer"
                    className="inline-flex h-11 items-center gap-2 rounded-sm px-4 text-sm font-semibold text-ink ring-1 ring-line ring-inset transition-colors hover:ring-ink"
                  >
                    YouTube
                    <ArrowUpRight className="size-4" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

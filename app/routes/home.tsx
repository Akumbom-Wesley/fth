import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Link } from "react-router";
import { localeOf } from "~/common-ground/public.server";
import { EpisodeCard } from "~/components/podcast/episode-card";
import { VideoPlayer } from "~/components/podcast/video-player";
import { Button } from "~/components/ui/button";
import { getDb } from "~/db";
import { localizePath, useLocale, useT } from "~/i18n";
import { CONTACT } from "~/lib/contact";
import { pageMeta, siteOrigin } from "~/lib/meta";
import { publishedEpisodes, syncIfStale } from "~/podcast/episodes.server";
import { toPublicEpisode } from "~/podcast/public.server";
import type { Route } from "./+types/home";

export const meta = ({ location, matches }: Route.MetaArgs) =>
  pageMeta(location.pathname, "home.metaTitle", "home.metaDescription", {
    origin: siteOrigin(matches),
  });

export async function loader({ params }: Route.LoaderArgs) {
  const locale = localeOf(params.lang);
  await syncIfStale(getDb());
  const episodes = (await publishedEpisodes(getDb(), 4)).map((e) => toPublicEpisode(e, locale));
  return { latest: episodes[0] ?? null, recent: episodes.slice(1) };
}

const label = "text-xs font-semibold uppercase tracking-[0.14em]";

export default function Home({ loaderData }: Route.ComponentProps) {
  const t = useT();
  const locale = useLocale();
  const { latest, recent } = loaderData;
  const to = (path: string) => localizePath(path, locale);

  return (
    <>
      {/* Hero */}
      <section className="mx-auto w-full max-w-page px-5 pt-14 pb-12 sm:px-8 sm:pt-24 sm:pb-16">
        <p className={`${label} text-brand`}>{t("home.eyebrow")}</p>
        <h1 className="mt-4 max-w-4xl text-5xl font-light leading-[1.05] tracking-tight sm:text-7xl">
          Listen. Model. <span className="font-semibold text-brand">Grow.</span>
        </h1>
        <p className="mt-6 max-w-2xl text-lg text-ink-muted sm:text-xl">{t("home.intro")}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          {latest ? (
            <>
              <Button asChild size="lg">
                <Link to={to(`/episodes/${latest.slug}`)}>{t("home.watchLatest")}</Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to={to("/episodes")}>{t("home.allEpisodes")}</Link>
              </Button>
            </>
          ) : (
            <Button asChild size="lg">
              <a href={CONTACT.youtube} rel="noopener noreferrer">
                {t("home.watch")}
                <ArrowUpRight data-icon="inline-end" />
              </a>
            </Button>
          )}
        </div>
      </section>

      {/* Latest episode, on the dark "stage" band (ADR 0008) */}
      {latest ? (
        <section aria-labelledby="latest" className="bg-stage text-white">
          <div className="mx-auto grid w-full max-w-page items-center gap-8 px-5 py-14 sm:px-8 sm:py-24 lg:grid-cols-[3fr_2fr] lg:gap-14">
            <VideoPlayer videoId={latest.videoId} title={latest.title} thumb={latest.thumbLarge} />
            <div>
              <h2 id="latest" className={`${label} text-white/70`}>
                {t("home.latest")} · {latest.label}
              </h2>
              <p className="mt-3 text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
                {latest.title}
              </p>
              <p className="mt-3 text-white/80">
                {latest.guestName}
                {latest.guestRole ? `, ${latest.guestRole}` : ""}
              </p>
              {latest.summary[0] && (
                <p className="mt-5 line-clamp-4 text-white/70">{latest.summary[0]}</p>
              )}
              <Link
                to={to("/episodes")}
                className="mt-6 inline-flex min-h-11 items-center gap-2 font-semibold text-white underline-offset-4 hover:underline"
              >
                {t("home.allEpisodes")}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      ) : (
        <p className="mx-auto w-full max-w-page px-5 pb-16 text-ink-muted sm:px-8">
          {t("home.noEpisodes")}
        </p>
      )}

      {/* More episodes */}
      {recent.length > 0 && (
        <section
          aria-labelledby="recent"
          className="mx-auto w-full max-w-page px-5 py-14 sm:px-8 sm:py-24"
        >
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 id="recent" className="text-2xl font-semibold tracking-tight sm:text-3xl">
              {t("home.recent")}
            </h2>
            <Link
              to={to("/episodes")}
              className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-brand hover:underline"
            >
              {t("home.allEpisodes")}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="mt-8 grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
            {recent.map((e) => (
              <EpisodeCard key={e.slug} e={e} />
            ))}
          </div>
        </section>
      )}

      {/* Mission */}
      <section aria-labelledby="mission" className="border-y border-line bg-surface-alt">
        <div className="mx-auto grid w-full max-w-page gap-6 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-[1fr_2fr] lg:gap-16">
          <div>
            <p className={`${label} text-brand`}>{t("home.missionLabel")}</p>
            <h2 id="mission" className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">
              Listen. Model. Grow.
            </h2>
          </div>
          <p className="text-lg leading-relaxed text-ink-muted sm:text-xl">
            {t("about.missionBody")}
          </p>
        </div>
      </section>

      {/* Common Ground and Subscribe */}
      <section className="mx-auto grid w-full max-w-page gap-6 px-5 py-14 sm:px-8 sm:py-24 md:grid-cols-2">
        <div className="rounded-xl border border-line bg-surface p-6 sm:p-8">
          <p className={`${label} text-brand`}>FTH</p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight">Common Ground</h2>
          <p className="mt-3 text-ink-muted">{t("home.cgBody")}</p>
          <Button asChild variant="outline" className="mt-6">
            <Link to={to("/common-ground")}>{t("home.cgLink")}</Link>
          </Button>
        </div>
        <div className="rounded-xl border border-line bg-surface p-6 sm:p-8">
          <p className={`${label} text-brand`}>YouTube</p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight">{t("home.subscribeTitle")}</h2>
          <p className="mt-3 text-ink-muted">{t("home.subscribeBody")}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild>
              <a href={`${CONTACT.youtube}?sub_confirmation=1`} rel="noopener noreferrer">
                {t("home.subscribe")}
                <ArrowUpRight data-icon="inline-end" />
              </a>
            </Button>
            <Button asChild variant="outline">
              <a href={CONTACT.whatsappUrl} rel="noopener noreferrer">
                {t("home.whatsapp")}
              </a>
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}

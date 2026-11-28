import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Link } from "react-router";
import { localeOf } from "~/common-ground/public.server";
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
  const episodes = (await publishedEpisodes(getDb())).map((e) => toPublicEpisode(e, locale));
  return {
    latest: episodes[0] ?? null,
    guests: episodes.map((e) => e.guestName).filter(Boolean),
  };
}

const label = "text-xs font-semibold uppercase tracking-[0.16em]";
const WORDS = ["Listen.", "Model.", "Grow."];

/** Guest names drifting slowly across the page. Pauses on hover. */
function GuestStrip({ names, title }: { names: string[]; title: string }) {
  if (names.length === 0) return null;
  const row = (hidden: boolean) => (
    <ul
      aria-hidden={hidden || undefined}
      className="flex shrink-0 items-center gap-10 pr-10 sm:gap-16 sm:pr-16"
    >
      {names.map((n) => (
        <li
          key={n}
          className="flex items-center gap-10 whitespace-nowrap text-3xl font-light tracking-tight text-ink sm:gap-16 sm:text-5xl"
        >
          {n}
          <span aria-hidden="true" className="size-2 rounded-full bg-brand sm:size-3" />
        </li>
      ))}
    </ul>
  );
  return (
    <section aria-label={title} className="overflow-hidden py-12 sm:py-16">
      <p className={`${label} mx-auto w-full max-w-page px-5 text-ink-muted sm:px-8`}>{title}</p>
      <div className="group mt-6 flex w-max animate-marquee hover:[animation-play-state:paused]">
        {row(false)}
        {row(true)}
      </div>
    </section>
  );
}

export default function Home({ loaderData }: Route.ComponentProps) {
  const t = useT();
  const locale = useLocale();
  const { latest, guests } = loaderData;
  const to = (path: string) => localizePath(path, locale);

  return (
    <>
      {/* Opening: the idea and the latest episode, on the dark stage band */}
      <section className="relative overflow-hidden bg-stage text-white">
        <div className="mx-auto grid w-full max-w-page gap-10 px-5 pt-16 pb-32 sm:px-8 sm:pt-24 sm:pb-44 lg:grid-cols-[3fr_2fr] lg:items-end lg:gap-16">
          <div>
            <p className={`${label} animate-rise text-brand-glow`}>{t("home.eyebrow")}</p>
            <h1 className="mt-5 text-6xl font-light leading-[0.95] tracking-tight sm:text-8xl">
              {WORDS.map((w, i) => (
                <span
                  key={w}
                  className={`mr-[0.25em] inline-block animate-rise ${i === 2 ? "font-semibold text-brand-glow" : ""}`}
                  style={{ animationDelay: `${150 + i * 140}ms` }}
                >
                  {w}
                </span>
              ))}
            </h1>
            <p
              className="mt-7 max-w-xl animate-rise text-lg text-white/70 sm:text-xl"
              style={{ animationDelay: "600ms" }}
            >
              {t("home.intro")}
            </p>
          </div>

          {latest && (
            <div
              className="animate-rise border-stage-line lg:border-l lg:pl-10"
              style={{ animationDelay: "750ms" }}
            >
              <p className={`${label} text-white/60`}>
                {t("home.latest")} · {latest.label}
              </p>
              <h2 className="mt-3 text-2xl font-semibold leading-snug tracking-tight sm:text-3xl">
                <Link to={to(`/episodes/${latest.slug}`)} className="hover:text-brand-glow">
                  {latest.title}
                </Link>
              </h2>
              <p className="mt-2 text-white/70">
                {latest.guestName}
                {latest.guestRole ? `, ${latest.guestRole}` : ""}
              </p>
              <Link
                to={to("/episodes")}
                className="group mt-6 inline-flex min-h-11 items-center gap-2 font-semibold text-brand-glow"
              >
                {t("home.allEpisodes")}
                <ArrowRight
                  className="size-4 transition-transform duration-200 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* The player sits across the edge of the dark band */}
      {latest ? (
        <div className="relative z-10 mx-auto -mt-24 w-full max-w-5xl px-5 sm:-mt-36 sm:px-8">
          <div
            className="animate-rise rounded-xl shadow-2xl shadow-stage/30"
            style={{ animationDelay: "900ms" }}
          >
            <VideoPlayer
              videoId={latest.videoId}
              title={latest.title}
              thumb={latest.thumbLarge}
              thumbHd={latest.thumbHd}
              pulse
            />
          </div>
        </div>
      ) : (
        <p className="mx-auto w-full max-w-page px-5 py-12 text-ink-muted sm:px-8">
          {t("home.noEpisodes")}
        </p>
      )}

      <GuestStrip names={guests} title={t("home.guestsLabel")} />

      {/* Mission */}
      <section aria-labelledby="mission" className="border-y border-line bg-surface-alt">
        <div className="reveal mx-auto grid w-full max-w-page gap-8 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-[1fr_2fr] lg:gap-16">
          <div>
            <p className={`${label} text-brand`}>{t("home.missionLabel")}</p>
            <h2 id="mission" className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
              Listen. Model. Grow.
            </h2>
          </div>
          <p className="border-l-2 border-brand pl-6 text-xl font-light leading-relaxed text-ink sm:pl-8 sm:text-2xl">
            {t("about.missionBody")}
          </p>
        </div>
      </section>

      {/* Common Ground and Subscribe */}
      <section className="mx-auto grid w-full max-w-page gap-5 px-5 py-16 sm:px-8 sm:py-24 md:grid-cols-2">
        <Link
          to={to("/common-ground")}
          className="reveal group flex flex-col justify-between rounded-xl bg-brand p-7 text-white transition-transform duration-300 hover:-translate-y-1 sm:p-10 motion-reduce:transition-none"
        >
          <div>
            <p className={`${label} text-brand-glow`}>FTH</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
              Common Ground
            </h2>
            <p className="mt-4 max-w-md text-white/80">{t("home.cgBody")}</p>
          </div>
          <span className="mt-10 inline-flex items-center gap-2 font-semibold">
            {t("home.cgLink")}
            <ArrowRight
              className="size-4 transition-transform duration-200 group-hover:translate-x-1"
              aria-hidden="true"
            />
          </span>
        </Link>

        <div className="reveal flex flex-col justify-between rounded-xl border border-line bg-surface p-7 sm:p-10">
          <div>
            <p className={`${label} text-brand`}>YouTube</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
              {t("home.subscribeTitle")}
            </h2>
            <p className="mt-4 max-w-md text-ink-muted">{t("home.subscribeBody")}</p>
          </div>
          <div className="mt-10 flex flex-wrap gap-3">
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

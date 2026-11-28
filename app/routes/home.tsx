import { ArrowRight, ArrowUpRight, Play } from "lucide-react";
import { Link } from "react-router";
import { localeOf } from "~/common-ground/public.server";
import { PlayDialog } from "~/components/podcast/play-dialog";
import { Button } from "~/components/ui/button";
import { getDb } from "~/db";
import { localizePath, useLocale, useT } from "~/i18n";
import { CONTACT } from "~/lib/contact";
import { pageMeta, siteOrigin } from "~/lib/meta";
import { revealDelay } from "~/lib/use-reveal";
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
    art: episodes.map((e) => ({ slug: e.slug, thumb: e.thumbLarge, title: e.title })),
    guests: episodes.map((e) => e.guestName).filter(Boolean),
  };
}

const label = "text-xs font-semibold uppercase tracking-[0.18em]";

type Art = { slug: string; thumb: string; title: string };

/**
 * The hero's wall of episode artwork (after Acquired): three rows drifting
 * slowly in alternating directions behind the headline.
 */
function ArtWall({ art }: { art: Art[] }) {
  if (art.length === 0) return null;
  // Enough tiles to fill a wide screen, then doubled for a seamless loop.
  const tiles = Array.from({ length: Math.max(8, art.length) }, (_, i) => art[i % art.length]);
  const rows = [0, 1, 2].map((r) => [
    ...tiles.slice(r % tiles.length),
    ...tiles.slice(0, r % tiles.length),
  ]);
  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 flex flex-col justify-center gap-3 opacity-20 grayscale sm:opacity-35 [mask-image:linear-gradient(to_right,transparent_0%,transparent_25%,black_75%)] sm:gap-4"
    >
      {rows.map((row, r) => (
        <div
          // biome-ignore lint/suspicious/noArrayIndexKey: fixed set of three rows
          key={r}
          className="flex w-max animate-marquee gap-3 sm:gap-4"
          style={{
            animationDuration: `${90 + r * 25}s`,
            animationDirection: r % 2 === 1 ? "reverse" : "normal",
          }}
        >
          {[...row, ...row].map((a, i) => (
            <img
              // biome-ignore lint/suspicious/noArrayIndexKey: tiles repeat on purpose
              key={`${a.slug}-${i}`}
              src={a.thumb}
              alt=""
              width={640}
              height={360}
              className="aspect-video w-60 rounded-sm object-cover sm:w-80 lg:w-96"
            />
          ))}
        </div>
      ))}
    </div>
  );
}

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
          className="flex items-center gap-10 whitespace-nowrap text-2xl font-light tracking-tight text-ink sm:gap-16 sm:text-4xl"
        >
          {n}
          <span aria-hidden="true" className="size-2 rounded-full bg-brand sm:size-2.5" />
        </li>
      ))}
    </ul>
  );
  return (
    <section
      aria-label={title}
      className="reveal overflow-hidden border-b border-line py-14 sm:py-20"
    >
      <p className={`${label} mx-auto w-full max-w-page px-5 text-ink-muted sm:px-8`}>{title}</p>
      <div className="mt-8 flex w-max animate-marquee hover:[animation-play-state:paused]">
        {row(false)}
        {row(true)}
      </div>
    </section>
  );
}

export default function Home({ loaderData }: Route.ComponentProps) {
  const t = useT();
  const locale = useLocale();
  const { latest, art, guests } = loaderData;
  const to = (path: string) => localizePath(path, locale);

  return (
    <>
      {/* Hero: the artwork wall, the idea, and Play */}
      <section className="relative isolate flex min-h-[calc(100svh-4rem)] items-end overflow-hidden bg-stage text-white">
        <ArtWall art={art} />
        {/* Scrims keep the words readable over the artwork (after Acquired) */}

        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(to_top,var(--color-stage)_0%,transparent_45%)]"
        />

        <div className="relative mx-auto w-full max-w-page px-5 pt-32 pb-14 sm:px-8 sm:pb-20">
          <p className={`${label} animate-rise text-brand-glow`}>{t("home.eyebrow")}</p>
          <h1 className="mt-5 max-w-5xl text-6xl font-extralight leading-[0.95] tracking-[-0.04em] sm:text-7xl lg:text-8xl xl:text-[7.5rem]">
            {["Listen.", "Model.", "Grow."].map((w, i) => (
              <span
                key={w}
                className={`mr-[0.22em] inline-block animate-rise ${i === 2 ? "font-semibold" : ""}`}
                style={{ animationDelay: `${120 + i * 130}ms` }}
              >
                {w}
              </span>
            ))}
          </h1>
          <p
            className="mt-7 max-w-xl animate-rise text-lg text-white/75 sm:text-xl"
            style={{ animationDelay: "560ms" }}
          >
            {t("home.intro")}
          </p>

          {latest && (
            <div
              className="mt-10 flex animate-rise flex-col gap-6 border-t border-white/15 pt-8 sm:flex-row sm:items-center sm:justify-between"
              style={{ animationDelay: "720ms" }}
            >
              <div>
                <p className={`${label} text-white/60`}>
                  {t("home.latest")} · {latest.label}
                </p>
                <p className="mt-2 text-xl font-semibold tracking-tight sm:text-2xl">
                  {latest.title}
                </p>
                <p className="mt-1 text-white/70">{latest.guestName}</p>
              </div>
              <div className="flex flex-wrap gap-3">
                <PlayDialog
                  videoId={latest.videoId}
                  title={latest.title}
                  href={to(`/episodes/${latest.slug}`)}
                  className="inline-flex h-12 items-center gap-3 rounded-sm bg-white px-6 font-semibold text-stage transition-colors hover:bg-white/90"
                >
                  <Play className="size-4 fill-current" aria-hidden="true" />
                  {t("home.playLatest")}
                </PlayDialog>
                <Link
                  to={to("/episodes")}
                  className="inline-flex h-12 items-center gap-2 rounded-sm px-5 font-semibold text-white ring-1 ring-white/30 ring-inset transition-colors hover:bg-white/10"
                >
                  {t("home.allEpisodes")}
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* About the show (after Acquired's photo-and-story block) */}
      <section className="mx-auto grid w-full max-w-page items-center gap-10 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-2 lg:gap-20">
        {latest && (
          <figure className="reveal">
            <img
              src={latest.thumbHd}
              alt={`${latest.guestName}, Further Than Here ${latest.label}`}
              width={1280}
              height={720}
              loading="lazy"
              className="aspect-[4/3] w-full rounded-sm object-cover"
            />
            <figcaption className="mt-3 text-xs uppercase tracking-[0.14em] text-ink-muted">
              {latest.label} · {latest.guestName}
            </figcaption>
          </figure>
        )}
        <div className="reveal" style={revealDelay(150)}>
          <p className={`${label} text-brand`}>{t("home.missionLabel")}</p>
          <h2 className="mt-4 text-4xl font-light leading-[1.05] tracking-[-0.03em] sm:text-6xl">
            {t("about.title")}
          </h2>
          <p className="mt-6 text-lg leading-relaxed text-ink-muted">{t("about.missionBody")}</p>
          <Link
            to={to("/about")}
            className="group mt-8 inline-flex h-12 items-center gap-2 rounded-sm bg-ink px-6 font-semibold text-white transition-colors hover:bg-brand"
          >
            {t("home.aboutLink")}
            <ArrowRight
              className="size-4 transition-transform duration-200 group-hover:translate-x-1"
              aria-hidden="true"
            />
          </Link>
        </div>
      </section>

      <GuestStrip names={guests} title={t("home.guestsLabel")} />

      {/* Common Ground and Subscribe */}
      <section className="mx-auto grid w-full max-w-page gap-4 px-5 py-20 sm:px-8 sm:py-28 md:grid-cols-2">
        <Link
          to={to("/common-ground")}
          className="reveal group flex min-h-80 flex-col justify-between rounded-sm bg-brand p-8 text-white transition-colors hover:bg-brand-hover sm:p-12"
        >
          <div>
            <p className={`${label} text-brand-glow`}>FTH</p>
            <h2 className="mt-4 text-4xl font-light tracking-[-0.03em] sm:text-5xl">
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

        <div
          className="reveal flex min-h-80 flex-col justify-between rounded-sm bg-surface-alt p-8 sm:p-12"
          style={revealDelay(150)}
        >
          <div>
            <p className={`${label} text-brand`}>YouTube</p>
            <h2 className="mt-4 text-4xl font-light tracking-[-0.03em] sm:text-5xl">
              {t("home.subscribeTitle")}
            </h2>
            <p className="mt-4 max-w-md text-ink-muted">{t("home.subscribeBody")}</p>
          </div>
          <div className="mt-10 flex flex-wrap gap-3">
            <Button asChild size="lg" className="rounded-sm">
              <a href={`${CONTACT.youtube}?sub_confirmation=1`} rel="noopener noreferrer">
                {t("home.subscribe")}
                <ArrowUpRight data-icon="inline-end" />
              </a>
            </Button>
            <Button asChild size="lg" variant="outline" className="rounded-sm">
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

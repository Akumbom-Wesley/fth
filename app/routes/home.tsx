import { ArrowRight, ArrowUpRight, Play } from "lucide-react";
import { Fragment, type ReactNode } from "react";
import { Link } from "react-router";
import { localeOf } from "~/common-ground/public.server";
import { PlayDialog } from "~/components/podcast/play-dialog";
import { ReviewCard } from "~/components/podcast/reviews";
import { SectionHeading } from "~/components/site/blocks";
import { Button } from "~/components/ui/button";
import { imageUrl, type SectionId } from "~/content/settings";
import { useContact, useSiteSettings } from "~/content/use-settings";
import { getDb } from "~/db";
import { localizePath, useLocale, useT } from "~/i18n";
import { pageMeta, siteBits } from "~/lib/meta";
import { revealDelay } from "~/lib/use-reveal";
import { publishedEpisodes, syncIfStale } from "~/podcast/episodes.server";
import { toPublicEpisode } from "~/podcast/public.server";
import { featuredReviews, type PublicReview } from "~/podcast/reviews.server";
import type { Route } from "./+types/home";

export const meta = ({ location, matches }: Route.MetaArgs) =>
  pageMeta(location.pathname, "home.metaTitle", "home.metaDescription", {
    ...siteBits(matches),
  });

export async function loader({ params }: Route.LoaderArgs) {
  const locale = localeOf(params.lang);
  await syncIfStale(getDb());
  const rows = await publishedEpisodes(getDb());
  const episodes = rows.map((e) => ({ id: e.id, ...toPublicEpisode(e, locale) }));
  return {
    episodes,
    art: episodes.map((e) => ({ slug: e.slug, thumb: e.thumbLarge, title: e.title })),
    guests: episodes.map((e) => e.guestName).filter(Boolean),
    reviews: await featuredReviews(getDb()),
  };
}

/** Featured reviews moving slowly across the page (after Acquired's listener wall). */
function ReviewWall({
  reviews,
  label,
  title,
}: {
  reviews: PublicReview[];
  label: string;
  title: string;
}) {
  if (reviews.length === 0) return null;
  // Enough cards to fill a wide screen, then doubled for a seamless loop.
  const cards = Array.from(
    { length: Math.max(6, reviews.length) },
    (_, i) => reviews[i % reviews.length],
  );
  const row = (hidden: boolean) => (
    <ul aria-hidden={hidden || undefined} className="flex shrink-0 gap-4 pr-4">
      {cards.map((r, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: cards repeat on purpose
        <li key={`${r.id}-${i}`} className="w-80 shrink-0 sm:w-96">
          <ReviewCard r={r} showEpisode />
        </li>
      ))}
    </ul>
  );
  return (
    <section aria-labelledby="reviews-wall" className="overflow-hidden pb-16 sm:pb-24">
      <SectionHeading
        id="reviews-wall"
        label={label}
        title={title}
        className="mx-auto mb-10 w-full max-w-page px-5 sm:px-8"
      />
      <div
        className="flex w-max animate-marquee hover:[animation-play-state:paused]"
        style={{ animationDuration: `${Math.max(40, cards.length * 9)}s` }}
      >
        {row(false)}
        {row(true)}
      </div>
    </section>
  );
}

const label = "text-xs font-semibold uppercase tracking-[0.18em]";

type Art = { slug: string; thumb: string; title: string };

/**
 * The hero's wall of episode artwork (after Acquired): three rows drifting
 * slowly in alternating directions. On phones and tablets it sits behind
 * the top of the hero ("background"); on laptops and up it is its own panel
 * beside the words ("panel"), so it never sits behind the text.
 */
function ArtWall({ art, variant }: { art: Art[]; variant: "background" | "panel" }) {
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
      className={
        variant === "background"
          ? "absolute inset-0 flex flex-col justify-start gap-3 pt-4 opacity-35 grayscale [mask-image:linear-gradient(to_bottom,black_0%,black_18%,transparent_42%)] sm:justify-center sm:gap-4 sm:pt-0 sm:[mask-image:linear-gradient(to_right,transparent_0%,transparent_25%,black_75%)] lg:hidden"
          : "hidden min-w-0 flex-col gap-4 overflow-hidden opacity-60 grayscale [mask-image:linear-gradient(to_right,transparent_0%,black_14%,black_86%,transparent_100%)] lg:flex"
      }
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
              className={`shimmer-dark aspect-video rounded-sm object-cover ${variant === "background" ? "w-60 sm:w-80" : "w-64 xl:w-72"}`}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

/**
 * Guests so far: two ribbons crossing at a slight angle, moving in opposite
 * directions. They stay inside the page column, under the heading, and fade
 * out at both ends (Akumbom: not edge to edge). The first carries the label and the names on FTH
 * green; the second repeats them on the dark stage colour.
 */
function GuestRibbons({
  names,
  label: eyebrow,
  title,
}: {
  names: string[];
  label: string;
  title: string;
}) {
  if (names.length === 0) return null;
  // Repeat so each ribbon is wider than any screen, then double for a seamless loop.
  const items = Array.from(
    { length: Math.max(10, names.length * 2) },
    (_, i) => names[i % names.length],
  );
  const run = (tone: "green" | "dark", hidden: boolean) => (
    <ul
      aria-hidden={hidden || undefined}
      className="flex shrink-0 items-center gap-8 pr-8 sm:gap-12 sm:pr-12"
    >
      {items.map((n, i) => (
        <li
          // biome-ignore lint/suspicious/noArrayIndexKey: names repeat on purpose
          key={`${n}-${i}`}
          className="flex items-center gap-8 whitespace-nowrap text-xl font-light tracking-tight sm:gap-10 sm:text-2xl"
        >
          {n}
          <span
            aria-hidden="true"
            className={`size-2 rounded-full ${tone === "green" ? "bg-brand-glow" : "bg-brand"}`}
          />
        </li>
      ))}
    </ul>
  );
  return (
    <section
      aria-labelledby="guests"
      className="relative overflow-hidden pt-4 pb-8 sm:pt-6 sm:pb-10"
    >
      <div className="reveal mx-auto mb-4 w-full max-w-page px-5 sm:mb-6 sm:px-8">
        <p className={`${label} text-brand`}>{eyebrow}</p>
        <h2 id="guests" className="mt-3 text-3xl font-light tracking-[-0.03em] sm:text-4xl">
          {title}
        </h2>
      </div>
      <p className="sr-only">{names.join(", ")}</p>
      <div className="mx-auto w-full max-w-page px-5 sm:px-8">
        <div className="overflow-hidden py-8 [mask-image:linear-gradient(to_right,transparent_0%,black_10%,black_90%,transparent_100%)]">
          <div className="relative z-10 -mx-16 -rotate-[1.5deg] bg-brand py-4 text-white shadow-lg shadow-stage/20 sm:py-5">
            <div className="flex w-max animate-marquee" style={{ animationDuration: "60s" }}>
              {run("green", true)}
              {run("green", true)}
            </div>
          </div>
          <div className="-mx-16 -mt-2 rotate-[1.5deg] bg-stage py-4 text-white/90 sm:-mt-3 sm:py-5">
            <div
              className="flex w-max animate-marquee"
              style={{ animationDuration: "75s", animationDirection: "reverse" }}
            >
              {run("dark", true)}
              {run("dark", true)}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function Home({ loaderData }: Route.ComponentProps) {
  const CONTACT = useContact();
  const t = useT();
  const locale = useLocale();
  const { art, guests, episodes } = loaderData;
  const to = (path: string) => localizePath(path, locale);
  const settings = useSiteSettings();
  // The featured episode is chosen in the Website CMS (Home page layout).
  const latest =
    (settings.featuredEpisode !== "latest" &&
      episodes.find((e) => e.id === settings.featuredEpisode)) ||
    episodes[0] ||
    null;
  const aboutPhoto = settings.aboutImage ? imageUrl(settings.aboutImage) : latest?.thumbHd;

  const sections: Record<SectionId, ReactNode> = {
    hero: (
      <>
        {/* Hero: the artwork wall, the idea, and Play */}
        <section className="relative isolate flex min-h-[80svh] items-end overflow-hidden bg-stage text-white sm:min-h-[calc(100svh-4rem)] lg:min-h-0 lg:items-center">
          <ArtWall art={art} variant="background" />
          {/* Scrims keep the words readable over the artwork (after Acquired) */}

          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[linear-gradient(to_top,var(--color-stage)_0%,transparent_45%)] lg:hidden"
          />

          <div className="relative mx-auto w-full max-w-page px-5 pt-32 pb-14 sm:px-8 sm:pb-20 lg:py-20 xl:py-24">
            {/* Laptops and up: words on the left, the moving wall on the right */}
            <div className="lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-center lg:gap-12">
              <div className="min-w-0">
                <p className={`${label} animate-rise text-brand-glow`}>{t("home.eyebrow")}</p>
                <h1 className="mt-5 text-5xl font-extralight leading-[0.95] tracking-[-0.04em] sm:text-6xl lg:text-7xl xl:text-8xl">
                  {["Listen.", "Model.", "Grow."].map((w, i) => (
                    <span
                      key={w}
                      className={`mr-[0.22em] inline-block animate-rise lg:mr-0 lg:block ${i === 2 ? "font-semibold" : ""}`}
                      style={{ animationDelay: `${120 + i * 130}ms` }}
                    >
                      {w}
                    </span>
                  ))}
                </h1>
                <p
                  className="mt-6 max-w-xl animate-rise text-base text-white/75 sm:text-lg"
                  style={{ animationDelay: "560ms" }}
                >
                  {t("home.intro")}
                </p>
              </div>
              <ArtWall art={art} variant="panel" />
            </div>

            {latest && (
              <div
                className="mt-10 flex animate-rise flex-col gap-6 border-t border-white/15 pt-8 sm:flex-row sm:items-center sm:justify-between"
                style={{ animationDelay: "720ms" }}
              >
                <div>
                  <p className={`${label} text-white/60`}>
                    {t("home.latest")} · {latest.label}
                  </p>
                  <p className="mt-2 text-lg font-semibold tracking-tight sm:text-xl">
                    {latest.title}
                  </p>
                  <p className="mt-1 text-white/70">{latest.guestName}</p>
                </div>
                <div className="flex flex-wrap gap-3">
                  <PlayDialog
                    videoId={latest.videoId}
                    title={latest.title}
                    href={to(`/episodes/${latest.slug}`)}
                    className="inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-sm bg-white px-6 py-3 text-center font-semibold text-stage transition-colors hover:bg-white/90 sm:w-auto"
                  >
                    <Play className="size-4 fill-current" aria-hidden="true" />
                    {t("home.playLatest")}
                  </PlayDialog>
                  <Link
                    to={to("/episodes")}
                    className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-sm px-5 py-3 font-semibold text-white ring-1 ring-white/30 ring-inset transition-colors hover:bg-white/10 sm:w-auto"
                  >
                    {t("home.allEpisodes")}
                  </Link>
                </div>
              </div>
            )}
          </div>
        </section>
      </>
    ),
    about: (
      <>
        {/* About the show (after Acquired's photo-and-story block) */}
        <section className="mx-auto grid w-full max-w-page items-center gap-10 px-5 pt-20 pb-14 sm:px-8 sm:pt-28 sm:pb-20 lg:grid-cols-2 lg:gap-20">
          {latest && (
            <figure className="reveal">
              <img
                src={aboutPhoto}
                alt={`${latest.guestName}, Further Than Here ${latest.label}`}
                width={1280}
                height={720}
                loading="lazy"
                className="shimmer aspect-[4/3] w-full rounded-sm object-cover"
              />
              <figcaption className="mt-3 text-xs uppercase tracking-[0.14em] text-ink-muted">
                {latest.label} · {latest.guestName}
              </figcaption>
            </figure>
          )}
          <div className="reveal" style={revealDelay(150)}>
            <p className={`${label} text-brand`}>{t("home.missionLabel")}</p>
            <h2 className="mt-4 text-3xl font-light leading-[1.1] tracking-[-0.03em] sm:text-5xl">
              {t("about.title")}
            </h2>
            <p className="mt-5 text-base leading-relaxed text-ink-muted">
              {t("about.missionBody")}
            </p>
            <Link
              to={to("/about")}
              className="group mt-8 inline-flex min-h-12 items-center gap-2 rounded-sm bg-ink px-6 py-3 font-semibold text-white transition-colors hover:bg-brand"
            >
              {t("home.aboutLink")}
              <ArrowRight
                className="size-4 transition-transform duration-200 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Link>
          </div>
        </section>
      </>
    ),
    guests: (
      <GuestRibbons names={guests} label={t("home.guestsLabel")} title={t("home.guestsTitle")} />
    ),
    reviews: (
      <ReviewWall
        reviews={loaderData.reviews}
        label={t("reviews.label")}
        title={t("reviews.title")}
      />
    ),
    involved: (
      <>
        {/* Get involved: Common Ground and Subscribe */}
        <section
          aria-labelledby="involved"
          className="mx-auto w-full max-w-page px-5 pt-8 pb-20 sm:px-8 sm:pt-10 sm:pb-28"
        >
          <div className="reveal mb-10 sm:mb-12">
            <p className={`${label} text-brand`}>{t("home.involvedLabel")}</p>
            <h2 id="involved" className="mt-3 text-3xl font-light tracking-[-0.03em] sm:text-4xl">
              {t("home.involvedTitle")}
            </h2>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <Link
              to={to("/common-ground")}
              className="reveal group flex min-h-80 flex-col justify-between rounded-sm bg-brand p-6 text-white transition-colors hover:bg-brand-hover sm:p-12"
            >
              <div>
                <p className={`${label} text-brand-glow`}>{t("home.inPerson")}</p>
                <h3 className="mt-4 text-2xl font-light tracking-[-0.03em] sm:text-3xl">
                  Common Ground
                </h3>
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
              className="reveal flex min-h-80 flex-col justify-between rounded-sm bg-surface-alt p-6 sm:p-12"
              style={revealDelay(150)}
            >
              <div>
                <p className={`${label} text-brand`}>{t("home.online")}</p>
                <h3 className="mt-4 text-2xl font-light tracking-[-0.03em] sm:text-3xl">
                  {t("home.subscribeTitle")}
                </h3>
                <p className="mt-4 max-w-md text-ink-muted">{t("home.subscribeBody")}</p>
              </div>
              <div className="mt-10 flex flex-wrap gap-3">
                <Button asChild size="lg" className="w-full rounded-sm whitespace-normal sm:w-auto">
                  <a href={`${CONTACT.youtube}?sub_confirmation=1`} rel="noopener noreferrer">
                    {t("home.subscribe")}
                    <ArrowUpRight data-icon="inline-end" />
                  </a>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="w-full rounded-sm whitespace-normal sm:w-auto"
                >
                  <a href={CONTACT.whatsappUrl} rel="noopener noreferrer">
                    {t("home.whatsapp")}
                  </a>
                </Button>
              </div>
            </div>
          </div>
        </section>
      </>
    ),
  };

  // Order and visibility come from the Website CMS (Home page layout).
  return (
    <>
      {settings.homeSections
        .filter((sec) => sec.visible)
        .map((sec) => (
          <Fragment key={sec.id}>{sections[sec.id]}</Fragment>
        ))}
    </>
  );
}

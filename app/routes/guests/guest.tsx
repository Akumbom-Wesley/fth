import { ArrowLeft, ArrowRight } from "lucide-react";
import { data, Link } from "react-router";
import { localeOf } from "~/common-ground/public.server";
import { FollowLinks } from "~/components/podcast/follow-links";
import { Stars } from "~/components/podcast/reviews";
import { SectionHeading } from "~/components/site/blocks";
import { getDb } from "~/db";
import { localizePath, useLocale, useT } from "~/i18n";
import { pageMeta, siteOrigin, siteTexts } from "~/lib/meta";
import { revealDelay } from "~/lib/use-reveal";
import { publicGuestBySlug } from "~/podcast/guests.server";
import { guestOwnReview } from "~/podcast/reviews.server";
import { episodeLabel } from "~/podcast/slug";
import { thumbnailUrl } from "~/podcast/youtube";
import type { Route } from "./+types/guest";

export const meta = ({ location, matches, loaderData }: Route.MetaArgs) => {
  if (!loaderData) return [{ title: "Further Than Here" }];
  const g = loaderData.guest;
  const origin = siteOrigin(matches);
  return pageMeta(
    location.pathname,
    { text: `${g.name} | Further Than Here` },
    { text: g.bio.slice(0, 200) || [g.role, g.organisation].filter(Boolean).join(", ") || g.name },
    {
      origin,
      texts: siteTexts(matches),
      image: g.photo ? (g.photo.startsWith("/") ? `${origin}${g.photo}` : g.photo) : undefined,
    },
  );
};

export async function loader({ params }: Route.LoaderArgs) {
  const locale = localeOf(params.lang);
  const found = await publicGuestBySlug(getDb(), params.slug);
  if (!found) throw data(null, { status: 404 });
  const g = found.guest;
  const ownReview = await guestOwnReview(getDb(), g.id);
  const fmt = new Intl.DateTimeFormat(locale === "fr" ? "fr-FR" : "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  return {
    ownReview,
    guest: {
      name: g.name,
      role: g.role,
      organisation: g.organisation,
      bio: (locale === "fr" && g.bioFr ? g.bioFr : g.bioEn) ?? "",
      photo: found.photo,
      hasPhoto: found.hasPhoto,
    },
    links: found.links,
    episodes: found.episodes.map((e) => ({
      label: episodeLabel(e.number),
      slug: e.slug,
      title: e.title,
      thumb: e.videoId ? thumbnailUrl(e.videoId, "large") : null,
      released: e.releasedOn ? fmt.format(new Date(`${e.releasedOn}T00:00:00Z`)) : "",
    })),
  };
}

const label = "text-xs font-semibold uppercase tracking-[0.18em]";

export default function Guest({ loaderData }: Route.ComponentProps) {
  const t = useT();
  const locale = useLocale();
  const { guest: g, links, episodes } = loaderData;
  const to = (path: string) => localizePath(path, locale);
  const subtitle = [g.role, g.organisation].filter(Boolean).join(", ");

  return (
    <>
      <section className="bg-stage text-white">
        <div className="mx-auto grid w-full max-w-page gap-8 px-5 pt-8 pb-12 sm:px-8 sm:pt-12 sm:pb-16 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:items-end md:gap-12">
          <div className="animate-rise">
            <Link
              to={to("/guests")}
              className="mb-6 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-white/80 hover:text-white md:hidden"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              {t("guests.back")}
            </Link>
            {g.photo ? (
              <img
                src={g.photo}
                alt={g.name}
                width={640}
                height={800}
                className={`shimmer-dark aspect-[4/5] w-full rounded-sm object-cover ${g.hasPhoto ? "" : "object-right"}`}
              />
            ) : (
              <div className="flex aspect-[4/5] items-center justify-center rounded-sm bg-white/5 text-7xl font-extralight text-white/40">
                {g.name.slice(0, 1)}
              </div>
            )}
          </div>
          <div className="animate-rise" style={{ animationDelay: "150ms" }}>
            <Link
              to={to("/guests")}
              className="mb-6 hidden min-h-11 items-center gap-2 text-sm font-semibold text-white/80 hover:text-white md:inline-flex"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              {t("guests.back")}
            </Link>
            <p className={`${label} text-brand-glow`}>{t("guests.guestLabel")}</p>
            <h1 className="mt-3 text-4xl font-extralight leading-[1.05] tracking-[-0.04em] sm:text-6xl">
              {g.name}
            </h1>
            {subtitle && <p className="mt-3 text-lg text-white/80">{subtitle}</p>}
            {g.bio && <p className="mt-6 max-w-xl leading-relaxed text-white/70">{g.bio}</p>}
          </div>
        </div>
      </section>

      {loaderData.ownReview && (
        <section className="mx-auto w-full max-w-page px-5 pt-16 sm:px-8 sm:pt-20">
          <figure className="reveal max-w-3xl border-l-2 border-brand pl-6 sm:pl-8">
            <Stars rating={loaderData.ownReview.rating} />
            <blockquote className="mt-4 text-2xl font-light leading-snug tracking-[-0.02em] sm:text-3xl">
              &ldquo;{loaderData.ownReview.body}&rdquo;
            </blockquote>
            <figcaption className="mt-4 text-sm text-ink-muted">
              {loaderData.ownReview.name}, {t("guests.onTheShow")}
            </figcaption>
          </figure>
        </section>
      )}

      {links.length > 0 && (
        <section
          aria-labelledby="follow"
          className="mx-auto w-full max-w-page px-5 pt-16 sm:px-8 sm:pt-20"
        >
          <SectionHeading
            id="follow"
            label={t("guests.followLabel")}
            title={t("guests.followTitle", { name: g.name.split(" ")[0] })}
            className="mb-8"
          />
          <div className="reveal" style={revealDelay(100)}>
            <FollowLinks links={links} />
          </div>
        </section>
      )}

      <section
        aria-labelledby="eps"
        className="mx-auto w-full max-w-page px-5 py-16 sm:px-8 sm:py-20"
      >
        <SectionHeading
          id="eps"
          label={t("nav.episodes")}
          title={t("guests.episodesWith", { name: g.name })}
          className="mb-8"
        />
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {episodes.map((e, i) => (
            <li key={e.slug} className="reveal" style={revealDelay(i * 100)}>
              <Link to={to(`/episodes/${e.slug}`)} className="group block">
                {e.thumb && (
                  <div className="overflow-hidden rounded-sm">
                    <img
                      src={e.thumb}
                      alt=""
                      width={640}
                      height={360}
                      loading="lazy"
                      className="shimmer aspect-video w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                    />
                  </div>
                )}
                <p className="mt-3 text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted">
                  {e.label}
                  {e.released ? ` · ${e.released}` : ""}
                </p>
                <p className="mt-1 text-lg font-semibold leading-snug group-hover:text-brand">
                  {e.title}
                </p>
                <span className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-brand">
                  {t("episodes.open")}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

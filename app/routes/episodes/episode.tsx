import { env } from "cloudflare:workers";
import { ArrowLeft, ArrowRight, ArrowUpRight, Star } from "lucide-react";
import { data, Link, redirect } from "react-router";
import { localeOf } from "~/common-ground/public.server";
import { ipHash } from "~/common-ground/spam.server";
import { FollowLinks } from "~/components/podcast/follow-links";
import { ListenerReviewForm, ReviewCard, Stars } from "~/components/podcast/reviews";
import { VideoPlayer } from "~/components/podcast/video-player";
import { SectionHeading } from "~/components/site/blocks";
import { getDb } from "~/db";
import { localizePath, useLocale, useT } from "~/i18n";
import { pageMeta, siteBits } from "~/lib/meta";
import { revealDelay } from "~/lib/use-reveal";
import { neighbours, publishedEpisodeByNumber } from "~/podcast/episodes.server";
import { guestPublicBits } from "~/podcast/guests.server";
import { toPublicEpisode } from "~/podcast/public.server";
import { averageRating, parseReviewForm } from "~/podcast/reviews";
import { episodeReviews, saveListenerReview, tooManyReviewsFrom } from "~/podcast/reviews.server";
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
    { ...siteBits(matches), image: e.thumbLarge, type: "video.episode" },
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
  const [guest, reviews] = await Promise.all([
    row.guestId ? guestPublicBits(db, row.guestId) : null,
    episodeReviews(db, row.id),
  ]);
  return {
    episode: toPublicEpisode(row, locale),
    guest,
    prev: nav(prev),
    next: nav(next),
    reviews,
    average: averageRating(reviews.map((r) => r.rating)),
  };
}

/** A listener's review. Saved as pending; the team approves it first. */
export async function action({ params, request }: Route.ActionArgs) {
  const locale = localeOf(params.lang);
  const number = numberFromSlug(params.slug);
  const db = getDb();
  const row = number === null ? null : await publishedEpisodeByNumber(db, number);
  if (!row) throw data(null, { status: 404 });
  const parsed = parseReviewForm(await request.formData(), "listener");
  if (parsed.kind === "trap") return { sent: true as const };
  if (parsed.kind === "invalid") {
    return data({ errors: parsed.errors, values: parsed.values }, { status: 400 });
  }
  const hash = await ipHash(env.DB, request.headers.get("CF-Connecting-IP"));
  if (await tooManyReviewsFrom(db, hash)) {
    return data(
      { errors: { body: "reviews.errTooMany" as const }, values: {} as Record<string, string> },
      { status: 429 },
    );
  }
  await saveListenerReview(db, row.id, parsed.data, locale, hash);
  return { sent: true as const };
}

export default function Episode({ loaderData, actionData }: Route.ComponentProps) {
  const t = useT();
  const locale = useLocale();
  const { episode: e, guest, prev, next } = loaderData;
  const to = (path: string) => localizePath(path, locale);

  return (
    <article>
      <div className="bg-stage text-white">
        <div className="mx-auto w-full max-w-page px-5 pt-8 pb-12 sm:px-8 sm:pt-12 sm:pb-16">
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
          {/* Never taller than the screen on a big monitor */}
          <div className="mt-8 max-w-5xl">
            <VideoPlayer videoId={e.videoId} title={e.title} thumb={e.thumbLarge} />
          </div>
          <p className="mt-3 text-sm text-white/60">
            {t("episodes.playHint")} {locale === "fr" ? t("episodes.englishNote") : ""}
          </p>
        </div>
      </div>

      <div className="mx-auto grid w-full max-w-page gap-12 px-5 py-12 sm:px-8 sm:py-16 lg:grid-cols-[2fr_1fr]">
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

        <aside className="reveal h-fit rounded-sm bg-surface-alt p-6" style={revealDelay(150)}>
          <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">
            {t("episodes.aboutGuest", { name: e.guestName })}
          </h2>
          <div className="mt-4 flex items-center gap-4">
            {guest?.photo && (
              <img
                src={guest.photo}
                alt=""
                width={96}
                height={96}
                className="shimmer size-16 shrink-0 rounded-sm object-cover"
              />
            )}
            <div className="min-w-0">
              <p className="font-semibold">{e.guestName}</p>
              {e.guestRole && <p className="text-sm text-ink-muted">{e.guestRole}</p>}
            </div>
          </div>
          {e.guestBio && (
            <p className="mt-4 text-sm leading-relaxed text-ink-muted">{e.guestBio}</p>
          )}
          {guest && guest.links.length > 0 && (
            <div className="mt-5">
              <FollowLinks links={guest.links.slice(0, 3)} compact />
            </div>
          )}
          {guest?.slug && (
            <Link
              to={to(`/guests/${guest.slug}`)}
              className="group mt-5 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-brand"
            >
              {t("guests.profile", { name: e.guestName.split(" ")[0] })}
              <ArrowRight
                className="size-4 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          )}
        </aside>
      </div>

      <section
        id="reviews"
        aria-labelledby="reviews-title"
        className="mx-auto w-full max-w-page border-t border-line px-5 py-12 sm:px-8 sm:py-14"
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHeading
            id="reviews-title"
            label={t("reviews.label")}
            title={t("reviews.title")}
          />
          <p className="reveal flex items-center gap-2 text-sm text-ink-muted">
            {loaderData.average !== null ? (
              <>
                <Stars rating={loaderData.average} />
                {t("reviews.average", {
                  rating: loaderData.average,
                  count: loaderData.reviews.length,
                })}
              </>
            ) : (
              t("reviews.none")
            )}
          </p>
        </div>
        {loaderData.reviews.length > 0 && (
          <ul className="mt-8 grid gap-4 sm:grid-cols-2">
            {loaderData.reviews.map((r, i) => (
              <li key={r.id} className="reveal" style={revealDelay((i % 2) * 80)}>
                <ReviewCard r={r} />
              </li>
            ))}
          </ul>
        )}
        <details className="reveal group mt-8" open={Boolean(actionData)}>
          <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-sm px-5 font-semibold ring-1 ring-line ring-inset transition-colors hover:ring-ink group-open:mb-4 [&::-webkit-details-marker]:hidden">
            <Star className="size-4" aria-hidden="true" />
            {t("reviews.leave")}
          </summary>
          <ListenerReviewForm
            errors={(actionData && "errors" in actionData && actionData.errors) || {}}
            values={(actionData && "values" in actionData && actionData.values) || undefined}
            sent={Boolean(actionData && "sent" in actionData && actionData.sent)}
          />
        </details>
      </section>

      {(prev || next) && (
        <nav
          aria-label={t("episodes.title")}
          className="mx-auto grid w-full max-w-page gap-4 border-t border-line px-5 py-10 sm:grid-cols-2 sm:px-8"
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

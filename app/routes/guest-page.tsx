import { CalendarDays, Check, MapPin } from "lucide-react";
import { data, Form, useNavigation } from "react-router";
import { localeOf } from "~/common-ground/public.server";
import { StarPicker } from "~/components/podcast/reviews";
import { labelClass } from "~/components/site/blocks";
import { useContact } from "~/content/use-settings";
import { getDb } from "~/db";
import { type MessageKey, useT } from "~/i18n";
import { pageMeta } from "~/lib/meta";
import { guestAssets } from "~/podcast/assets.server";
import { confirmAttendance } from "~/podcast/pipeline.server";
import {
  type AssetKind,
  canSee,
  downloadName,
  formatDay,
  formatTime,
  lines,
  mapLink,
  portalPhase,
} from "~/podcast/portal";
import { parseReviewForm } from "~/podcast/reviews";
import { guestByLinkToken, saveGuestReview } from "~/podcast/reviews.server";
import { thumbnailUrl } from "~/podcast/youtube";
import type { Route } from "./+types/guest-page";

/**
 * A guest's private page at /r/<code> (Sprint 7): the recording details,
 * how to prepare, "I'll be there", and afterwards their review. Never
 * cached or indexed, and sends no referrer (workers/security-headers.ts).
 */
export const meta = ({ location }: Route.MetaArgs) =>
  pageMeta(location.pathname, "guestPage.metaTitle", undefined, { noindex: true });

export async function loader({ params }: Route.LoaderArgs) {
  const db = getDb();
  const found = await guestByLinkToken(db, params.token);
  if (!found) return data({ found: false as const }, { status: 404 });
  const lang = localeOf(params.lang);
  const g = found.guest;
  const r = found.review;
  const ep = found.episode;
  const phase = portalPhase(g.status, g.recordingDate);
  const published = ep?.status === "published";
  const assets = phase === "after" ? await guestAssets(db, g.id) : [];
  const counts: Partial<Record<AssetKind, number>> = {};
  const files = assets.map((a) => {
    counts[a.kind] = (counts[a.kind] ?? 0) + 1;
    return {
      id: a.id,
      kind: a.kind,
      url: a.url,
      name: downloadName(a.kind, counts[a.kind] ?? 1, ep?.number ?? null, a.key),
    };
  });
  const promoOk = canSee(g.promoVisible, published);
  const photosOk = canSee(g.photosVisible, published);
  const promo = files.filter((f) => f.kind !== "photo");
  const photos = files.filter((f) => f.kind === "photo");
  return {
    found: true as const,
    name: g.name,
    photo: g.photo,
    episode: ep ? { label: ep.label, title: ep.title } : null,
    video:
      published && ep?.videoId
        ? {
            id: ep.videoId,
            title: ep.title,
            thumb: thumbnailUrl(ep.videoId, "large"),
            href: `${lang === "fr" ? "/fr" : ""}/episodes/${ep.slug}`,
          }
        : null,
    promo: promoOk ? promo : [],
    promoLater: !promoOk && promo.length > 0,
    photos: photosOk ? photos : [],
    drive: photosOk ? g.driveUrl : "",
    photosLater: !photosOk && (photos.length > 0 || Boolean(g.driveUrl)),
    phase,
    prep: {
      day: g.recordingDate ? formatDay(g.recordingDate, lang) : null,
      time: g.recordingTime ? formatTime(g.recordingTime, lang) : null,
      venue: g.venue,
      map: mapLink(g.venue, g.venueMapUrl),
      bring: lines(g.bring),
      brief: g.brief,
      questions: g.shareQuestions ? lines(g.questions) : [],
      confirmed: Boolean(g.confirmedAt),
    },
    showReview: phase === "after" || Boolean(r),
    values: r
      ? {
          rating: String(r.rating),
          displayName: r.displayName,
          body: r.body,
          privateNote: r.privateNote,
          showPhoto: r.showPhoto ? "on" : "",
        }
      : { rating: "", displayName: g.name, body: "", privateNote: "", showPhoto: "" },
    hasReview: Boolean(r),
  };
}

export async function action({ params, request }: Route.ActionArgs) {
  const db = getDb();
  const found = await guestByLinkToken(db, params.token);
  if (!found) throw data(null, { status: 404 });
  const form = await request.formData();
  if (form.get("intent") === "confirm") {
    // Only while a recording is coming up.
    if (portalPhase(found.guest.status, found.guest.recordingDate) === "upcoming") {
      await confirmAttendance(db, found.guest.id);
    }
    return { confirmed: true as const };
  }
  const parsed = parseReviewForm(form, "guest");
  if (parsed.kind === "trap") return { saved: true as const };
  if (parsed.kind === "invalid") return { errors: parsed.errors, values: parsed.values };
  await saveGuestReview(
    db,
    found.guest.id,
    found.episode?.id ?? null,
    parsed.data,
    localeOf(params.lang),
    found.guest.name,
  );
  return { saved: true as const };
}

const input =
  "rounded-sm border border-line bg-surface px-3 text-base outline-none focus:border-brand";

export default function GuestPage({ loaderData, actionData }: Route.ComponentProps) {
  const CONTACT = useContact();
  const t = useT();
  const busy = useNavigation().state !== "idle";

  if (!loaderData.found) {
    return (
      <div className="mx-auto w-full max-w-2xl px-5 py-16 sm:px-8 sm:py-24">
        <h1 className="text-3xl font-semibold tracking-tight">{t("guestReview.notFoundTitle")}</h1>
        <p className="mt-4 text-ink-muted">{t("guestReview.notFoundBody")}</p>
        <a
          href={CONTACT.whatsappUrl}
          rel="noopener noreferrer"
          className="mt-8 inline-flex min-h-11 items-center rounded-sm px-5 font-semibold ring-1 ring-line ring-inset"
        >
          {t("cg.messageUs")}
        </a>
      </div>
    );
  }

  const { phase, prep } = loaderData;
  const before = phase !== "after";

  return (
    <>
      <section className="bg-stage text-white">
        <div className="mx-auto flex w-full max-w-3xl items-center gap-5 px-5 py-12 sm:px-8 sm:py-16">
          {loaderData.photo && (
            <img
              src={loaderData.photo}
              alt=""
              className="size-20 shrink-0 animate-rise rounded-full object-cover sm:size-24"
            />
          )}
          <div className="animate-rise" style={{ animationDelay: "120ms" }}>
            <p className="text-white/70">
              {t("guestReview.hello", { name: loaderData.name.split(" ")[0] })}
            </p>
            <h1 className="mt-1 text-2xl font-light leading-tight tracking-[-0.02em] sm:text-4xl">
              {before ? t("guestPage.titleBefore") : t("guestPage.titleAfter")}
            </h1>
            {!before && loaderData.episode && (
              <p className={`${labelClass} mt-3 text-brand-glow`}>
                {loaderData.episode.label} · {loaderData.episode.title}
              </p>
            )}
          </div>
        </div>
      </section>

      <div className="mx-auto grid w-full max-w-3xl gap-10 px-5 py-10 sm:px-8 sm:py-14">
        {before && phase === "waiting" && (
          <div className="rounded-sm bg-surface-alt p-5">
            <p className="text-ink-muted">{t("guestPage.noDate")}</p>
            <a
              href={CONTACT.whatsappUrl}
              rel="noopener noreferrer"
              className="mt-4 inline-flex min-h-11 items-center rounded-sm px-5 font-semibold ring-1 ring-line ring-inset"
            >
              {t("cg.messageUs")}
            </a>
          </div>
        )}

        {before && phase === "upcoming" && (
          <Recording
            prep={prep}
            justConfirmed={Boolean(actionData && "confirmed" in actionData)}
            busy={busy}
            whatsappUrl={CONTACT.whatsappUrl}
          />
        )}

        {before && prep.brief && (
          <section>
            <h2 className={`${labelClass} text-ink-muted`}>{t("guestPage.brief")}</h2>
            <p className="mt-3 whitespace-pre-line leading-relaxed">{prep.brief}</p>
          </section>
        )}

        {before && prep.bring.length > 0 && (
          <section>
            <h2 className={`${labelClass} text-ink-muted`}>{t("guestPage.bring")}</h2>
            <ul className="mt-3 grid gap-2">
              {prep.bring.map((item) => (
                <li key={item} className="flex gap-3">
                  <Check className="mt-1 size-4 shrink-0 text-brand" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {before && prep.questions.length > 0 && (
          <section>
            <h2 className={`${labelClass} text-ink-muted`}>{t("guestPage.questions")}</h2>
            <p className="mt-2 text-sm text-ink-muted">{t("guestPage.questionsHelp")}</p>
            <ol className="mt-4 grid gap-3">
              {prep.questions.map((q, i) => (
                <li key={q} className="flex gap-4 rounded-sm border border-line p-4">
                  <span className="font-semibold text-brand tabular-nums">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span>{q}</span>
                </li>
              ))}
            </ol>
          </section>
        )}

        {!before && <AfterRecording d={loaderData} />}

        {loaderData.showReview && (
          <ReviewSection loaderData={loaderData} actionData={actionData} busy={busy} />
        )}
      </div>
    </>
  );
}

import { AfterRecording } from "~/components/podcast/guest-after";

type Loaded = Extract<Route.ComponentProps["loaderData"], { found: true }>;

function Recording({
  prep,
  justConfirmed,
  busy,
  whatsappUrl,
}: {
  prep: Loaded["prep"];
  justConfirmed: boolean;
  busy: boolean;
  whatsappUrl: string;
}) {
  const t = useT();
  const confirmed = prep.confirmed || justConfirmed;
  return (
    <section className="overflow-hidden rounded-sm border border-line">
      <div className="grid sm:grid-cols-2">
        <div className="flex gap-4 p-5 sm:p-6">
          <CalendarDays className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden="true" />
          <div>
            <p className={`${labelClass} text-ink-muted`}>{t("guestPage.when")}</p>
            <p className="mt-1 text-lg font-semibold first-letter:uppercase">{prep.day}</p>
            <p className="text-ink-muted">{prep.time ?? t("guestPage.timeTbc")}</p>
          </div>
        </div>
        <div className="flex gap-4 border-line border-t p-5 sm:border-t-0 sm:border-l sm:p-6">
          <MapPin className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden="true" />
          <div>
            <p className={`${labelClass} text-ink-muted`}>{t("guestPage.where")}</p>
            <p className="mt-1 text-lg font-semibold">{prep.venue || t("guestPage.venueTbc")}</p>
            {prep.map && (
              <a
                href={prep.map}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-brand hover:underline"
              >
                {t("guestPage.map")}
              </a>
            )}
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4 border-line border-t bg-brand-tint p-5 sm:p-6">
        {confirmed ? (
          <p className="flex items-center gap-2 font-semibold text-brand">
            <Check className="size-5" aria-hidden="true" />
            {t("guestPage.confirmed")}
          </p>
        ) : (
          <Form method="post" className="flex flex-wrap items-center gap-4">
            <button
              type="submit"
              name="intent"
              value="confirm"
              disabled={busy}
              className="inline-flex min-h-12 w-full items-center justify-center rounded-sm bg-brand px-6 font-semibold text-white transition-colors hover:bg-ink sm:w-auto"
            >
              {t("guestPage.confirm")}
            </button>
            <span className="text-sm text-ink-muted">{t("guestPage.confirmHelp")}</span>
          </Form>
        )}
        <a
          href={whatsappUrl}
          rel="noopener noreferrer"
          className="text-sm font-semibold text-ink-muted hover:text-brand hover:underline"
        >
          {t("guestPage.change")}
        </a>
      </div>
    </section>
  );
}

function ReviewSection({
  loaderData,
  actionData,
  busy,
}: {
  loaderData: Loaded;
  actionData: Route.ComponentProps["actionData"];
  busy: boolean;
}) {
  const t = useT();
  const errors: Partial<Record<string, MessageKey>> =
    (actionData && "errors" in actionData && actionData.errors) || {};
  const values = (actionData && "values" in actionData && actionData.values) || loaderData.values;
  const saved = Boolean(actionData && "saved" in actionData);

  return (
    <section>
      <h2 className="text-2xl font-semibold tracking-tight">{t("guestPage.reviewTitle")}</h2>
      {saved ? (
        <p className="mt-4 rounded-sm bg-brand-tint p-5 font-medium text-brand">
          {t("guestReview.saved")}
        </p>
      ) : (
        <p className="mt-2 text-ink-muted">{t("guestReview.intro")}</p>
      )}

      <Form method="post" className="mt-8 grid gap-6" noValidate>
        <StarPicker
          defaultValue={Number(values.rating) || undefined}
          invalid={Boolean(errors.rating)}
        />
        {errors.rating && <p className="-mt-4 text-sm text-destructive">{t(errors.rating)}</p>}

        <label className="grid gap-2 text-sm font-medium">
          {t("reviews.body")}
          <span className="text-xs font-normal text-ink-muted">{t("guestReview.publicHelp")}</span>
          <textarea
            name="body"
            rows={5}
            maxLength={1200}
            defaultValue={values.body}
            className={`${input} py-2`}
          />
          {errors.body && <span className="font-normal text-destructive">{t(errors.body)}</span>}
        </label>

        <label className="grid gap-2 text-sm font-medium">
          {t("guestReview.private")}
          <span className="text-xs font-normal text-ink-muted">{t("guestReview.privateHelp")}</span>
          <textarea
            name="privateNote"
            rows={3}
            maxLength={1200}
            defaultValue={values.privateNote}
            className={`${input} py-2`}
          />
        </label>

        <div className="grid gap-4 sm:grid-cols-2 sm:items-end">
          <label className="grid gap-2 text-sm font-medium">
            {t("guestReview.nameShown")}
            <input
              name="displayName"
              defaultValue={values.displayName}
              maxLength={80}
              className={`${input} h-11`}
            />
            {errors.displayName && (
              <span className="font-normal text-destructive">{t(errors.displayName)}</span>
            )}
          </label>
          {loaderData.photo && (
            <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-sm bg-surface-alt px-4 text-sm">
              <input
                type="checkbox"
                name="showPhoto"
                defaultChecked={values.showPhoto === "on"}
                className="size-5 accent-brand"
              />
              {t("guestReview.showPhoto")}
            </label>
          )}
        </div>

        <button
          type="submit"
          disabled={busy}
          className="inline-flex min-h-12 w-full items-center justify-center rounded-sm bg-ink px-6 font-semibold text-white transition-colors hover:bg-brand sm:w-auto sm:justify-self-start"
        >
          {loaderData.hasReview || saved ? t("guestReview.update") : t("reviews.submit")}
        </button>
      </Form>
    </section>
  );
}

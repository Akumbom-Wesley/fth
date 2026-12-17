import { data, Form, useNavigation } from "react-router";
import { localeOf } from "~/common-ground/public.server";
import { StarPicker } from "~/components/podcast/reviews";
import { labelClass } from "~/components/site/blocks";
import { useContact } from "~/content/use-settings";
import { getDb } from "~/db";
import { type MessageKey, useT } from "~/i18n";
import { pageMeta } from "~/lib/meta";
import { parseReviewForm } from "~/podcast/reviews";
import { guestByReviewToken, saveGuestReview } from "~/podcast/reviews.server";
import type { Route } from "./+types/guest-review";

/**
 * A guest's private review page at /r/<code> (Sprint 5). Never cached or
 * indexed, and sends no referrer (workers/security-headers.ts).
 */
export const meta = ({ location }: Route.MetaArgs) =>
  pageMeta(location.pathname, "guestReview.metaTitle", undefined, { noindex: true });

export async function loader({ params }: Route.LoaderArgs) {
  const found = await guestByReviewToken(getDb(), params.token);
  if (!found) return data({ found: false as const }, { status: 404 });
  const r = found.review;
  return {
    found: true as const,
    name: found.guest.name,
    photo: found.guest.photo,
    episode: found.episode,
    values: r
      ? {
          rating: String(r.rating),
          displayName: r.displayName,
          body: r.body,
          privateNote: r.privateNote,
          showPhoto: r.showPhoto ? "on" : "",
        }
      : { rating: "", displayName: found.guest.name, body: "", privateNote: "", showPhoto: "" },
    hasReview: Boolean(r),
  };
}

export async function action({ params, request }: Route.ActionArgs) {
  const db = getDb();
  const found = await guestByReviewToken(db, params.token);
  if (!found) throw data(null, { status: 404 });
  const parsed = parseReviewForm(await request.formData(), "guest");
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

export default function GuestReview({ loaderData, actionData }: Route.ComponentProps) {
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

  const errors: Partial<Record<string, MessageKey>> =
    (actionData && "errors" in actionData && actionData.errors) || {};
  const values = (actionData && "values" in actionData && actionData.values) || loaderData.values;
  const saved = Boolean(actionData && "saved" in actionData);

  return (
    <>
      <section className="bg-stage text-white">
        <div className="mx-auto flex w-full max-w-2xl items-center gap-5 px-5 py-12 sm:px-8 sm:py-16">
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
              {t("guestReview.title")}
            </h1>
            {loaderData.episode && (
              <p className={`${labelClass} mt-3 text-brand-glow`}>
                {loaderData.episode.label} · {loaderData.episode.title}
              </p>
            )}
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-2xl px-5 py-10 sm:px-8 sm:py-14">
        {saved ? (
          <p className="rounded-sm bg-brand-tint p-5 font-medium text-brand">
            {t("guestReview.saved")}
          </p>
        ) : (
          <p className="text-ink-muted">{t("guestReview.intro")}</p>
        )}

        <Form method="post" className="mt-8 grid gap-6" noValidate>
          <StarPicker
            defaultValue={Number(values.rating) || undefined}
            invalid={Boolean(errors.rating)}
          />
          {errors.rating && <p className="-mt-4 text-sm text-destructive">{t(errors.rating)}</p>}

          <label className="grid gap-2 text-sm font-medium">
            {t("reviews.body")}
            <span className="text-xs font-normal text-ink-muted">
              {t("guestReview.publicHelp")}
            </span>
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
            <span className="text-xs font-normal text-ink-muted">
              {t("guestReview.privateHelp")}
            </span>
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
      </div>
    </>
  );
}

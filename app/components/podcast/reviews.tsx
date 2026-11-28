import { Star } from "lucide-react";
import { Form, useNavigation } from "react-router";
import { type MessageKey, useT } from "~/i18n";
import { cn } from "~/lib/utils";
import type { PublicReview } from "~/podcast/reviews.server";

/** Five stars, filled up to the rating. */
export function Stars({ rating, className }: { rating: number; className?: string }) {
  const t = useT();
  return (
    <span
      role="img"
      aria-label={t("reviews.starN", { n: rating })}
      className={cn("inline-flex gap-0.5", className)}
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          aria-hidden="true"
          className={cn(
            "size-4",
            n <= Math.round(rating) ? "fill-amber-400 text-amber-400" : "text-line",
          )}
        />
      ))}
    </span>
  );
}

/**
 * Pick 1 to 5 stars. Five radio buttons styled as stars, so it works with
 * no JavaScript and with a keyboard (arrow keys).
 */
export function StarPicker({
  name = "rating",
  defaultValue,
  invalid,
  size = "lg",
}: {
  name?: string;
  defaultValue?: number;
  invalid?: boolean;
  size?: "sm" | "lg";
}) {
  const t = useT();
  return (
    <fieldset className="grid gap-2">
      <legend className={cn("text-sm font-medium", size === "sm" ? "mb-1.5" : "mb-2")}>
        {t("reviews.stars")}
      </legend>
      <div className="star-picker flex flex-row-reverse justify-end gap-1">
        {[5, 4, 3, 2, 1].map((n) => (
          <label key={n} className="cursor-pointer">
            <input
              type="radio"
              name={name}
              value={n}
              defaultChecked={defaultValue === n}
              aria-invalid={invalid || undefined}
              className="sr-only"
            />
            <span className="sr-only">{t("reviews.starN", { n })}</span>
            <Star
              aria-hidden="true"
              className={cn(
                "rounded-sm text-line transition-colors",
                size === "sm" ? "size-8" : "size-9",
              )}
            />
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** One review: stars, words, who, and the episode. */
export function ReviewCard({ r, showEpisode = false }: { r: PublicReview; showEpisode?: boolean }) {
  const t = useT();
  return (
    <figure className="flex h-full flex-col rounded-sm bg-surface-alt p-6">
      <Stars rating={r.rating} />
      {r.body && (
        <blockquote className="mt-4 flex-1 leading-relaxed text-ink">
          &ldquo;{r.body}&rdquo;
        </blockquote>
      )}
      <figcaption className="mt-5 flex items-center gap-3">
        {r.photo && <img src={r.photo} alt="" className="size-9 rounded-full object-cover" />}
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold">{r.name}</span>
          <span className="block truncate text-xs text-ink-muted">
            {r.source === "guest" ? t("reviews.guestBadge") : t("reviews.listenerBadge")}
            {r.role ? ` · ${r.role}` : ""}
            {showEpisode && r.episode ? ` · ${r.episode.label}` : ""}
          </span>
        </span>
      </figcaption>
    </figure>
  );
}

/** The listener form on episode pages, kept compact. Every check happens on the server. */
export function ListenerReviewForm({
  errors,
  values,
  sent,
}: {
  errors: Partial<Record<string, MessageKey>>;
  values?: Record<string, string>;
  sent: boolean;
}) {
  const t = useT();
  const busy = useNavigation().state !== "idle";
  if (sent) {
    return (
      <p className="max-w-3xl rounded-sm bg-brand-tint p-5 font-medium text-brand">
        {t("reviews.thanks")}
      </p>
    );
  }
  const field =
    "rounded-sm border border-line bg-surface px-3 text-base font-normal outline-none focus:border-brand";
  return (
    <Form
      method="post"
      preventScrollReset
      className="grid max-w-3xl gap-4 rounded-sm bg-surface-alt p-5 sm:p-6"
      noValidate
    >
      <div aria-hidden="true" className="absolute -left-[10000px] h-px w-px overflow-hidden">
        <label>
          Website
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <div className="grid gap-4 sm:grid-cols-[auto_1fr] sm:items-start sm:gap-6">
        <div>
          <StarPicker
            size="sm"
            defaultValue={Number(values?.rating) || undefined}
            invalid={Boolean(errors.rating)}
          />
          {errors.rating && <p className="mt-1 text-sm text-destructive">{t(errors.rating)}</p>}
        </div>
        <label className="grid gap-1.5 text-sm font-medium">
          {t("reviews.name")}
          <input
            name="displayName"
            defaultValue={values?.displayName}
            maxLength={80}
            autoComplete="name"
            aria-invalid={errors.displayName ? true : undefined}
            className={`${field} h-11`}
          />
          {errors.displayName && (
            <span className="font-normal text-destructive">{t(errors.displayName)}</span>
          )}
        </label>
      </div>
      <label className="grid gap-1.5 text-sm font-medium">
        {t("reviews.body")}
        <textarea
          name="body"
          rows={3}
          maxLength={1200}
          defaultValue={values?.body}
          placeholder={t("reviews.bodyHelp")}
          aria-invalid={errors.body ? true : undefined}
          className={`${field} py-2`}
        />
        {errors.body && <span className="font-normal text-destructive">{t(errors.body)}</span>}
      </label>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-ink-muted">{t("reviews.moderated")}</p>
        <button
          type="submit"
          name="intent"
          value="review"
          disabled={busy}
          className="inline-flex min-h-11 w-full items-center justify-center rounded-sm bg-ink px-6 font-semibold text-white transition-colors hover:bg-brand sm:w-auto"
        >
          {t("reviews.submit")}
        </button>
      </div>
    </Form>
  );
}

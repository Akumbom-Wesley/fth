import type { MessageKey } from "~/i18n";

/**
 * Review forms (Sprint 5): guests through their private link, listeners on
 * episode pages. Errors are message keys, shown in the page's language.
 */
export const BODY_MAX = 1000;
export const NAME_MAX = 60;

export type ReviewInput = {
  rating: number;
  displayName: string;
  body: string;
  privateNote: string;
  showPhoto: boolean;
};

export type ReviewParse =
  | { kind: "ok"; data: ReviewInput }
  | { kind: "trap" }
  | {
      kind: "invalid";
      errors: Partial<Record<keyof ReviewInput, MessageKey>>;
      values: Record<string, string>;
    };

const clean = (v: FormDataEntryValue | null, max: number) =>
  (typeof v === "string" ? v : "")
    .split("")
    .filter((c) => c === "\n" || (c.charCodeAt(0) >= 32 && c.charCodeAt(0) !== 127))
    .join("")
    .trim()
    .slice(0, max);

export function parseReviewForm(form: FormData, who: "guest" | "listener"): ReviewParse {
  if (clean(form.get("website"), 200) !== "") return { kind: "trap" };
  const values = {
    rating: clean(form.get("rating"), 2),
    displayName: clean(form.get("displayName"), NAME_MAX + 20),
    body: clean(form.get("body"), BODY_MAX + 200),
    privateNote: clean(form.get("privateNote"), BODY_MAX + 200),
    showPhoto: form.get("showPhoto") === "on" ? "on" : "",
  };
  const errors: Partial<Record<keyof ReviewInput, MessageKey>> = {};
  const rating = Number(values.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) errors.rating = "reviews.errRating";
  if (who === "listener" && !values.displayName) errors.displayName = "reviews.errName";
  if (values.displayName.length > NAME_MAX) errors.displayName = "reviews.errNameLong";
  if (who === "listener" && values.body.length < 10) errors.body = "reviews.errBodyShort";
  if (values.body.length > BODY_MAX || values.privateNote.length > BODY_MAX) {
    errors.body = "reviews.errBodyLong";
  }
  if (Object.keys(errors).length > 0) return { kind: "invalid", errors, values };
  return {
    kind: "ok",
    data: {
      rating,
      displayName: values.displayName,
      body: values.body,
      privateNote: who === "guest" ? values.privateNote : "",
      showPhoto: who === "guest" && values.showPhoto === "on",
    },
  };
}

/** Average to one decimal, or null with no ratings. */
export function averageRating(ratings: number[]): number | null {
  if (ratings.length === 0) return null;
  return Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length) * 10) / 10;
}

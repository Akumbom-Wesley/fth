import type { MessageKey } from "~/i18n";

/**
 * Shapes shared by the application form page and its server checks
 * (apply-form.server.ts). Nothing secret or heavy lives here.
 */
export const OCCUPATIONS = ["student", "working", "looking", "other"] as const;
export type Occupation = (typeof OCCUPATIONS)[number];

export const APPLY_FIELDS = [
  "gatheringId",
  "name",
  "country",
  "phone",
  "occupation",
  "filming",
  "adult",
  "rules",
  "website", // hidden trap field: people never see it, simple bots fill it in
] as const;
export type ApplyField = (typeof APPLY_FIELDS)[number];

export type ApplyValues = Record<ApplyField, string>;
export type ApplyErrors = Partial<Record<ApplyField, MessageKey>>;

export const NAME_MAX = 80;

export function emptyApplyValues(gatheringId = ""): ApplyValues {
  const values = Object.fromEntries(APPLY_FIELDS.map((f) => [f, ""])) as ApplyValues;
  return { ...values, gatheringId, country: "CM" };
}

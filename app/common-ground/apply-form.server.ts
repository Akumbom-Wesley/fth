import {
  APPLY_FIELDS,
  type ApplyErrors,
  type ApplyValues,
  NAME_MAX,
  OCCUPATIONS,
  type Occupation,
} from "./apply-form";
import { DEFAULT_COUNTRY, isCountry, normalizePhone } from "./phone.server";

/**
 * The public application form. Every check happens here, on the server, so
 * the form works the same with or without JavaScript. Errors are message
 * keys, shown in the page's language.
 */
export type ApplyData = {
  gatheringId: string;
  name: string;
  phoneE164: string;
  occupation: Occupation | null;
  filmingConsent: boolean;
};

export type ParsedApply =
  | { kind: "ok"; data: ApplyData }
  | { kind: "trap" }
  | { kind: "invalid"; errors: ApplyErrors; values: ApplyValues };

export function parseApplyForm(form: FormData): ParsedApply {
  const values = Object.fromEntries(
    APPLY_FIELDS.map((f) => {
      const v = form.get(f);
      return [f, typeof v === "string" ? v : ""];
    }),
  ) as ApplyValues;

  if (values.website.trim() !== "") return { kind: "trap" };

  const errors: ApplyErrors = {};
  // Collapse runs of spaces, drop control characters.
  const name = [...values.name]
    .filter((c) => c.charCodeAt(0) >= 32 && c.charCodeAt(0) !== 127)
    .join("")
    .replace(/\s+/g, " ")
    .trim();
  if (!name) errors.name = "apply.errName";
  else if (name.length > NAME_MAX) errors.name = "apply.errNameLong";

  const country = isCountry(values.country) ? values.country : DEFAULT_COUNTRY;
  const phone = normalizePhone(country, values.phone);
  if (!phone.ok) errors.phone = "apply.errPhone";

  const occupation = (OCCUPATIONS as readonly string[]).includes(values.occupation)
    ? (values.occupation as Occupation)
    : null;

  if (values.filming !== "yes" && values.filming !== "no") errors.filming = "apply.errFilming";
  if (values.adult !== "on") errors.adult = "apply.errAdult";
  if (values.rules !== "on") errors.rules = "apply.errRules";

  if (Object.keys(errors).length > 0 || !phone.ok) {
    return { kind: "invalid", errors, values: { ...values, country, website: "" } };
  }
  return {
    kind: "ok",
    data: {
      gatheringId: values.gatheringId,
      name,
      phoneE164: phone.e164,
      occupation,
      filmingConsent: values.filming === "yes",
    },
  };
}

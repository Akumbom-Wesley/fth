import {
  type CountryCode,
  getCountries,
  getCountryCallingCode,
  parsePhoneNumberFromString,
} from "libphonenumber-js/max";

/**
 * Phone numbers (Sprint 2 decision): Cameroon by default, any country allowed.
 * Checked with libphonenumber-js's full metadata and stored as E.164 (+237...).
 * Server only, so the large metadata never reaches the browser.
 */
export const DEFAULT_COUNTRY: CountryCode = "CM";

export type PhoneResult = { ok: true; e164: string } | { ok: false };

export function normalizePhone(country: string, number: string): PhoneResult {
  const code = isCountry(country) ? country : DEFAULT_COUNTRY;
  const raw = number.trim();
  if (!raw || raw.length > 30) return { ok: false };
  const parsed = parsePhoneNumberFromString(raw, code);
  if (!parsed?.isValid()) return { ok: false };
  return { ok: true, e164: parsed.number };
}

export function isCountry(value: string): value is CountryCode {
  return (getCountries() as string[]).includes(value);
}

export type CountryOption = { code: string; dial: string; label: string };

/** Countries for the dropdown, named in the page's language, Cameroon first. */
export function countryOptions(locale: "en" | "fr"): CountryOption[] {
  const names = new Intl.DisplayNames([locale], { type: "region" });
  const options = getCountries().map((code) => ({
    code,
    dial: `+${getCountryCallingCode(code)}`,
    label: names.of(code) ?? code,
  }));
  options.sort((a, b) => a.label.localeCompare(b.label, locale));
  const cameroon = options.findIndex((o) => o.code === DEFAULT_COUNTRY);
  const [cm] = options.splice(cameroon, 1);
  return [cm, ...options];
}

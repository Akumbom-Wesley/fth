import { useLocation } from "react-router";
import { en, type MessageKey, type Messages } from "./messages/en";
import { fr } from "./messages/fr";

/**
 * Languages (ADR 0006, ADR 0015). English lives at "/", French at "/fr/...".
 * The language always comes from the address, so a shared link opens in the
 * language it was shared in.
 */
export const LOCALES = ["en", "fr"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";

const DICTIONARIES: Record<Locale, Messages> = { en, fr };

/** The language of a URL path: "/fr" and "/fr/..." are French, all else English. */
export function localeFromPath(pathname: string): Locale {
  return pathname === "/fr" || pathname.startsWith("/fr/") ? "fr" : "en";
}

/** The path without its language prefix: "/fr/about" becomes "/about". */
export function stripLocale(pathname: string): string {
  if (localeFromPath(pathname) === "fr") return pathname.slice(3) || "/";
  return pathname || "/";
}

/** The same page in another language: ("/about", "fr") becomes "/fr/about". */
export function localizePath(pathname: string, locale: Locale): string {
  const base = stripLocale(pathname);
  if (locale === DEFAULT_LOCALE) return base;
  return base === "/" ? `/${locale}` : `/${locale}${base}`;
}

export type Translate = (key: MessageKey, vars?: Record<string, string | number>) => string;

export function getTranslator(locale: Locale): Translate {
  const dict = DICTIONARIES[locale];
  return (key, vars) => {
    let text = dict[key];
    if (vars) {
      for (const [name, value] of Object.entries(vars)) {
        text = text.replaceAll(`{${name}}`, String(value));
      }
    }
    return text;
  };
}

export function useLocale(): Locale {
  return localeFromPath(useLocation().pathname);
}

export function useT(): Translate {
  return getTranslator(useLocale());
}

export { en, fr, type MessageKey };

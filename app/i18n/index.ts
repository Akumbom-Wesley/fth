import { useLocation, useRouteLoaderData } from "react-router";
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

/**
 * Texts the team has edited in Team > Website (Sprint 6). Only edited keys
 * are listed; anything missing uses the wording that ships with the site.
 */
export type TextOverrides = Partial<Record<string, { en?: string | null; fr?: string | null }>>;

export function getTranslator(locale: Locale, overrides?: TextOverrides): Translate {
  const dict = DICTIONARIES[locale];
  return (key, vars) => {
    let text = overrides?.[key]?.[locale] || dict[key];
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

/** The edited texts, loaded once per page by the root route. */
export function useTextOverrides(): TextOverrides | undefined {
  return (useRouteLoaderData("root") as { texts?: TextOverrides } | undefined)?.texts;
}

export function useT(): Translate {
  return getTranslator(useLocale(), useTextOverrides());
}

export { en, fr, type MessageKey };

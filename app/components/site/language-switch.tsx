import { Link, useLocation } from "react-router";
import { LOCALES, localizePath, useLocale, useT } from "~/i18n";
import { cn } from "~/lib/utils";

/** EN | FR. Keeps you on the same page; the language is in the address. */
export function LanguageSwitch() {
  const t = useT();
  const current = useLocale();
  const { pathname, search } = useLocation();

  return (
    <nav aria-label={t("lang.label")} className="flex items-center text-sm font-semibold">
      {LOCALES.map((locale, i) => {
        const active = locale === current;
        return (
          <span key={locale} className="flex items-center">
            {i > 0 && (
              <span aria-hidden="true" className="px-1 text-line">
                |
              </span>
            )}
            <Link
              to={`${localizePath(pathname, locale)}${search}`}
              hrefLang={locale}
              lang={locale}
              aria-current={active ? "true" : undefined}
              aria-label={t(`lang.${locale}`)}
              className={cn(
                "inline-flex min-h-11 min-w-11 items-center justify-center rounded-md px-2 uppercase tracking-wider transition-colors",
                active ? "text-brand" : "text-ink-muted hover:text-ink",
              )}
            >
              {locale}
            </Link>
          </span>
        );
      })}
    </nav>
  );
}

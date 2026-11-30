import { NavLink } from "react-router";
import { Logo } from "~/components/brand/logo";
import { NAV_ITEMS } from "~/content/settings";
import { useSiteSettings } from "~/content/use-settings";
import { localizePath, useLocale, useT } from "~/i18n";
import { cn } from "~/lib/utils";
import { LanguageSwitch } from "./language-switch";

/** Logo, the main links and EN | FR. On phones the links move to a second row. */
export function SiteHeader() {
  const t = useT();
  const locale = useLocale();
  // Order and visibility come from the Website CMS (Menus).
  const navLinks = useSiteSettings()
    .headerMenu.filter((m) => m.visible)
    .map((m) => NAV_ITEMS[m.id]);

  const links = (className: string) => (
    <ul className={className}>
      {navLinks.map((l) => (
        <li key={l.path}>
          <NavLink
            to={localizePath(l.path, locale)}
            className={({ isActive }) =>
              cn(
                "inline-flex min-h-11 items-center text-sm font-semibold transition-colors",
                isActive ? "text-brand" : "text-ink-muted hover:text-ink",
              )
            }
          >
            {t(l.label)}
          </NavLink>
        </li>
      ))}
    </ul>
  );

  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex h-16 w-full max-w-page items-center justify-between gap-6 px-5 sm:px-8">
        <NavLink
          to={localizePath("/", locale)}
          aria-label={t("site.homeLink")}
          className="-m-2 shrink-0 p-2"
        >
          <Logo height={28} slot="header" />
        </NavLink>
        <div className="flex items-center gap-6">
          <nav aria-label={t("nav.menu")} className="hidden sm:block">
            {links("flex items-center gap-6")}
          </nav>
          <LanguageSwitch />
        </div>
      </div>
      <nav aria-label={t("nav.menu")} className="border-t border-line sm:hidden">
        {links("mx-auto flex w-full max-w-page items-center gap-6 overflow-x-auto px-5")}
      </nav>
    </header>
  );
}

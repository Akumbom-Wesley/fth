import { Link } from "react-router";
import { Logo } from "~/components/brand/logo";
import { localizePath, useLocale, useT } from "~/i18n";
import { LanguageSwitch } from "./language-switch";

export function SiteHeader() {
  const t = useT();
  const locale = useLocale();

  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex h-16 w-full max-w-page items-center justify-between px-5 sm:px-8">
        <Link to={localizePath("/", locale)} aria-label={t("site.homeLink")} className="-m-2 p-2">
          <Logo height={28} />
        </Link>
        <div className="flex items-center gap-2 sm:gap-6">
          <Link
            to={localizePath("/common-ground", locale)}
            className="inline-flex min-h-11 items-center text-sm font-semibold text-ink-muted transition-colors hover:text-brand"
          >
            {t("nav.commonGround")}
          </Link>
          <LanguageSwitch />
        </div>
      </div>
    </header>
  );
}

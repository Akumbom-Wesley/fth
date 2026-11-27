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
        <LanguageSwitch />
      </div>
    </header>
  );
}

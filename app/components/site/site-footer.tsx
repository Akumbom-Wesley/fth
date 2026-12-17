import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router";
import { Logo } from "~/components/brand/logo";
import { NAV_ITEMS } from "~/content/settings";
import { useContact, useSiteSettings } from "~/content/use-settings";
import { localizePath, useLocale, useT } from "~/i18n";

const heading = "text-xs font-semibold uppercase tracking-[0.18em] text-ink";
const link =
  "inline-flex min-h-10 items-center gap-1 text-sm text-ink-muted transition-colors hover:text-brand";

/**
 * Footer: the brand on top (full width on phones), then Explore and
 * Contact side by side even on small screens, then a slim bottom bar.
 */
export function SiteFooter() {
  const CONTACT = useContact();
  const explore = useSiteSettings()
    .footerMenu.filter((m) => m.visible)
    .map((m) => NAV_ITEMS[m.id]);
  const t = useT();
  const locale = useLocale();
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-line bg-surface-alt">
      <div className="mx-auto grid w-full max-w-page gap-10 px-5 pt-12 pb-10 sm:px-8 lg:grid-cols-[2fr_1fr_1fr] lg:gap-16 lg:pt-16">
        <div className="max-w-sm">
          <Logo height={28} slot="footer" />
          <p className="mt-4 text-sm leading-relaxed text-ink-muted">{t("footer.about")}</p>
          <a
            href={`${CONTACT.youtube}?sub_confirmation=1`}
            rel="noopener noreferrer"
            className="mt-5 inline-flex h-10 items-center gap-2 rounded-sm bg-ink px-4 text-sm font-semibold text-white transition-colors hover:bg-brand"
          >
            {t("home.subscribe")}
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </a>
        </div>

        <div className="grid grid-cols-2 gap-8 lg:contents">
          <nav aria-labelledby="footer-explore">
            <h2 id="footer-explore" className={heading}>
              {t("footer.exploreHeading")}
            </h2>
            <ul className="mt-3">
              {explore.map((item) => (
                <li key={item.path}>
                  <Link to={localizePath(item.path, locale)} className={link}>
                    {t(item.label)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <h2 className={heading}>{t("footer.contactHeading")}</h2>
            <ul className="mt-3">
              <li>
                <a href={CONTACT.whatsappUrl} rel="noopener noreferrer" className={link}>
                  {t("footer.whatsapp")}
                </a>
              </li>
              <li>
                <a href={CONTACT.youtube} rel="noopener noreferrer" className={link}>
                  {t("footer.youtube")}
                </a>
              </li>
              <li>
                <a href={`mailto:${CONTACT.email}`} className={link}>
                  {t("footer.email")}
                </a>
              </li>
              {CONTACT.socials.map(([name, url]) => (
                <li key={name}>
                  <a href={url} rel="noopener noreferrer" className={link}>
                    {name}
                  </a>
                </li>
              ))}
              <li className="mt-1 text-sm text-ink-muted">{CONTACT.phoneDisplay}</li>
            </ul>
          </div>
        </div>
      </div>

      <div className="border-t border-line">
        <div className="mx-auto flex w-full max-w-page flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-5 text-xs text-ink-muted sm:px-8">
          <p>{t("footer.copyright", { year })}</p>
          <p>{t("site.location")}</p>
        </div>
      </div>
    </footer>
  );
}

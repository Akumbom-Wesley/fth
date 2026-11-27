import { Logo } from "~/components/brand/logo";
import { useT } from "~/i18n";
import { CONTACT } from "~/lib/contact";

const linkClass =
  "inline-flex min-h-11 items-center text-ink-muted transition-colors hover:text-brand sm:min-h-0 sm:py-1";

export function SiteFooter() {
  const t = useT();
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-line bg-surface-alt">
      <div className="mx-auto grid w-full max-w-page gap-10 px-5 py-12 sm:grid-cols-[2fr_1fr_1fr] sm:px-8">
        <div>
          <Logo height={28} />
          <p className="mt-4 max-w-xs text-sm text-ink-muted">{t("footer.about")}</p>
          <p className="mt-2 text-sm text-ink-muted">{t("site.location")}</p>
        </div>

        <div>
          <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-ink">
            {t("footer.watchHeading")}
          </h2>
          <ul className="mt-3 text-sm">
            <li>
              <a href={CONTACT.youtube} rel="noopener noreferrer" className={linkClass}>
                {t("footer.youtube")}
              </a>
            </li>
          </ul>
        </div>

        <div>
          <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-ink">
            {t("footer.contactHeading")}
          </h2>
          <ul className="mt-3 text-sm">
            <li>
              <a href={CONTACT.whatsappUrl} rel="noopener noreferrer" className={linkClass}>
                {t("footer.whatsapp")}: {CONTACT.phoneDisplay}
              </a>
            </li>
            <li>
              <a href={`mailto:${CONTACT.email}`} className={linkClass}>
                {CONTACT.email}
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-line">
        <p className="mx-auto w-full max-w-page px-5 py-5 text-xs text-ink-muted sm:px-8">
          {t("footer.copyright", { year })}
        </p>
      </div>
    </footer>
  );
}

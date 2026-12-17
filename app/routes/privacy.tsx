import { PRIVACY_UPDATED } from "~/common-ground/texts";
import { useContact } from "~/content/use-settings";
import { useLocale, useT } from "~/i18n";
import { pageMeta, siteBits } from "~/lib/meta";
import type { Route } from "./+types/privacy";

export const meta = ({ location, matches }: Route.MetaArgs) =>
  pageMeta(location.pathname, "privacy.metaTitle", undefined, { ...siteBits(matches) });

const SECTIONS = [
  ["privacy.collectTitle", "privacy.collectBody"],
  ["privacy.whyTitle", "privacy.whyBody"],
  ["privacy.whoTitle", "privacy.whoBody"],
  ["privacy.keepTitle", "privacy.keepBody"],
  ["privacy.rightsTitle", "privacy.rightsBody"],
] as const;

export default function Privacy() {
  const CONTACT = useContact();
  const t = useT();
  const locale = useLocale();
  const updated = new Intl.DateTimeFormat(locale === "fr" ? "fr-FR" : "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Africa/Douala",
  }).format(new Date(PRIVACY_UPDATED));

  return (
    <article className="mx-auto w-full max-w-2xl px-5 py-12 sm:px-8 sm:py-20">
      <h1 className="text-4xl font-semibold tracking-tight">{t("privacy.title")}</h1>
      <p className="mt-2 text-sm text-ink-muted">{t("privacy.updated", { date: updated })}</p>
      <p className="mt-6 text-lg text-ink-muted">{t("privacy.intro")}</p>

      {SECTIONS.map(([title, body]) => (
        <section key={title} className="mt-10">
          <h2 className="text-xl font-semibold tracking-tight">{t(title)}</h2>
          <p className="mt-3 text-ink-muted">{t(body)}</p>
        </section>
      ))}

      <section className="mt-10">
        <h2 className="text-xl font-semibold tracking-tight">{t("privacy.contactTitle")}</h2>
        <p className="mt-3 text-ink-muted">
          {t("privacy.contactBody", { phone: CONTACT.phoneDisplay, email: CONTACT.email })}
        </p>
      </section>
    </article>
  );
}

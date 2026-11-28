import { ArrowUpRight } from "lucide-react";
import { Button } from "~/components/ui/button";
import { useT } from "~/i18n";
import { CONTACT } from "~/lib/contact";
import { pageMeta, siteOrigin } from "~/lib/meta";
import { revealDelay } from "~/lib/use-reveal";
import type { Route } from "./+types/about";

export const meta = ({ location, matches }: Route.MetaArgs) =>
  pageMeta(location.pathname, "about.metaTitle", "about.metaDescription", {
    origin: siteOrigin(matches),
  });

const label = "text-xs font-semibold uppercase tracking-[0.14em] text-brand";

export default function About() {
  const t = useT();
  const suggestUrl = `${CONTACT.whatsappUrl}?text=${encodeURIComponent(t("about.suggestMessage"))}`;

  return (
    <article>
      <header className="mx-auto w-full max-w-page px-5 pt-14 pb-12 sm:px-8 sm:pt-24 sm:pb-16">
        <p className={label}>Listen. Model. Grow.</p>
        <h1 className="mt-4 max-w-4xl text-3xl font-light leading-[1.15] tracking-tight sm:text-5xl">
          {t("about.title")}
        </h1>
      </header>

      <div className="mx-auto grid w-full max-w-page gap-12 px-5 pb-14 sm:px-8 sm:pb-24 lg:grid-cols-2 lg:gap-16">
        <section className="reveal">
          <h2 className="text-2xl font-semibold tracking-tight">{t("about.storyTitle")}</h2>
          <p className="mt-4 text-base leading-relaxed text-ink-muted">{t("about.storyBody")}</p>
        </section>
        <section className="reveal" style={revealDelay(150)}>
          <h2 className="text-2xl font-semibold tracking-tight">{t("about.missionTitle")}</h2>
          <p className="mt-4 text-base leading-relaxed text-ink-muted">{t("about.missionBody")}</p>
        </section>
      </div>

      <section className="reveal border-y border-line bg-surface-alt">
        <div className="mx-auto w-full max-w-page px-5 py-14 sm:px-8 sm:py-24">
          <h2 className="text-2xl font-semibold tracking-tight">{t("about.howTitle")}</h2>
          <ol className="mt-8 grid gap-8 md:grid-cols-3">
            {(["about.how1", "about.how2", "about.how3"] as const).map((k, i) => (
              <li key={k}>
                <span className="text-3xl font-light text-brand">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <p className="mt-3 text-base text-ink">{t(k)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <div className="mx-auto grid w-full max-w-page gap-12 px-5 py-14 sm:px-8 sm:py-24 lg:grid-cols-2 lg:gap-16">
        <section className="reveal">
          <h2 className="text-2xl font-semibold tracking-tight">{t("about.hostTitle")}</h2>
          <p className="mt-4 text-base leading-relaxed text-ink-muted">{t("about.hostBody")}</p>
        </section>
        <section
          className="reveal rounded-xl border border-line bg-surface p-6 sm:p-8"
          style={revealDelay(150)}
        >
          <h2 className="text-2xl font-semibold tracking-tight">{t("about.guestTitle")}</h2>
          <p className="mt-3 text-ink-muted">{t("about.guestBody")}</p>
          <Button asChild className="mt-6">
            <a href={suggestUrl} rel="noopener noreferrer">
              {t("about.suggest")}
              <ArrowUpRight data-icon="inline-end" />
            </a>
          </Button>
        </section>
      </div>
    </article>
  );
}

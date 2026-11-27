import { ArrowUpRight } from "lucide-react";
import { Button } from "~/components/ui/button";
import { getTranslator, localeFromPath, useT } from "~/i18n";
import { CONTACT } from "~/lib/contact";
import type { Route } from "./+types/home";

export function meta({ location }: Route.MetaArgs) {
  const t = getTranslator(localeFromPath(location.pathname));
  return [
    { title: t("home.metaTitle") },
    { name: "description", content: t("home.metaDescription") },
    { tagName: "link", rel: "alternate", hrefLang: "en", href: "/" },
    { tagName: "link", rel: "alternate", hrefLang: "fr", href: "/fr" },
  ];
}

/** Sprint placeholder. The real home page comes in a later sprint. */
export default function Home() {
  const t = useT();
  return (
    <section className="mx-auto flex w-full max-w-page flex-1 flex-col justify-center px-5 py-20 sm:px-8 sm:py-28">
      <h1 className="max-w-3xl text-5xl font-light leading-[1.05] tracking-tight sm:text-7xl">
        Listen. Model. <span className="font-semibold text-brand">Grow.</span>
      </h1>
      <p className="mt-6 max-w-prose text-lg text-ink-muted">{t("home.intro")}</p>
      <div className="mt-10 flex flex-wrap gap-3">
        <Button asChild size="lg" className="h-11 px-5 text-base">
          <a href={CONTACT.youtube} rel="noopener noreferrer">
            {t("home.watch")}
            <ArrowUpRight data-icon="inline-end" />
          </a>
        </Button>
        <Button asChild size="lg" variant="outline" className="h-11 px-5 text-base">
          <a href={`mailto:${CONTACT.email}`}>{t("home.email")}</a>
        </Button>
      </div>
    </section>
  );
}

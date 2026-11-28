import { Link } from "react-router";
import { localeOf, publicGathering } from "~/common-ground/public.server";
import { acceptsApplications } from "~/common-ground/state";
import { GatheringFacts } from "~/components/common-ground/gathering-facts";
import { Button } from "~/components/ui/button";
import { getDb } from "~/db";
import { localizePath, useLocale, useT } from "~/i18n";
import { CONTACT } from "~/lib/contact";
import { pageMeta, siteOrigin } from "~/lib/meta";
import { revealDelay } from "~/lib/use-reveal";
import type { Route } from "./+types/index";

export const meta = ({ location, matches }: Route.MetaArgs) =>
  pageMeta(location.pathname, "cg.metaTitle", "cg.metaDescription", {
    origin: siteOrigin(matches),
  });

export async function loader({ params }: Route.LoaderArgs) {
  return { gathering: await publicGathering(getDb(), localeOf(params.lang)) };
}

export default function CommonGround({ loaderData }: Route.ComponentProps) {
  const t = useT();
  const locale = useLocale();
  const g = loaderData.gathering;

  return (
    <div className="mx-auto w-full max-w-page px-5 py-14 sm:px-8 sm:py-20">
      <section className="max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand">
          {t("cg.eyebrow")}
        </p>
        <h1 className="mt-3 text-3xl font-light leading-[1.15] tracking-tight sm:text-5xl">
          {t("cg.title")}
        </h1>
        <p className="mt-5 max-w-prose text-base text-ink-muted">{t("cg.intro")}</p>
      </section>

      <div className="mt-14 grid gap-10 lg:grid-cols-[3fr_2fr] lg:items-start lg:gap-16">
        <section
          aria-labelledby="next"
          className="reveal rounded-xl border border-line bg-surface p-6 sm:p-8"
        >
          <h2
            id="next"
            className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted"
          >
            {g ? t("cg.nextTitle") : t("cg.noneTitle")}
          </h2>

          {!g ? (
            <>
              <p className="mt-4 text-ink-muted">{t("cg.noneBody")}</p>
              <Button asChild variant="outline" className="mt-6">
                <a href={CONTACT.whatsappUrl} rel="noopener noreferrer">
                  {t("cg.messageUs")}
                </a>
              </Button>
            </>
          ) : (
            <>
              <p className="mt-3 text-sm font-semibold text-ink-muted">Common Ground #{g.number}</p>
              <h3 className="mt-1 text-xl font-semibold tracking-tight sm:text-2xl">{g.title}</h3>
              {g.topic && <p className="mt-3 text-ink-muted">{g.topic}</p>}

              <GatheringFacts
                className="mt-6"
                when={g.when}
                venue={g.venue}
                places={
                  g.state === "open"
                    ? t("cg.placesLeft", { left: g.placesLeft, total: g.capacity })
                    : undefined
                }
              />

              <p className="mt-6 font-medium" data-state={g.state}>
                {g.state === "upcoming" && t("cg.stateUpcoming", { date: g.opens })}
                {g.state === "open" && t("cg.stateOpen", { date: g.closes })}
                {g.state === "waitlist" && t("cg.stateWaitlist")}
                {g.state === "full" && t("cg.stateFull")}
                {g.state === "closed" && t("cg.stateClosed")}
              </p>

              {acceptsApplications(g.state) && (
                <Button asChild size="lg" className="mt-6 w-full sm:w-auto">
                  <Link to={localizePath("/common-ground/apply", locale)}>
                    {g.state === "open" ? t("cg.apply") : t("cg.joinWaitlist")}
                  </Link>
                </Button>
              )}

              {g.prompts.length > 0 && (
                <div className="mt-8 border-t border-line pt-6">
                  <h4 className="text-sm font-semibold">{t("cg.prompts")}</h4>
                  <ul className="mt-3 grid gap-2 text-ink-muted">
                    {g.prompts.map((p) => (
                      <li key={p} className="flex gap-3">
                        <span aria-hidden="true" className="text-brand">
                          •
                        </span>
                        {p}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
        </section>

        <section aria-labelledby="how" className="reveal" style={revealDelay(150)}>
          <h2 id="how" className="text-xl font-semibold tracking-tight">
            {t("cg.howTitle")}
          </h2>
          <ol className="mt-5 grid gap-5">
            {(["cg.how1", "cg.how2", "cg.how3", "cg.how4"] as const).map((key, i) => (
              <li key={key} className="flex gap-4">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-tint text-sm font-semibold text-brand">
                  {i + 1}
                </span>
                <p className="pt-1 text-ink-muted">{t(key)}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}

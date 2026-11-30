import { ArrowRight } from "lucide-react";
import { Link } from "react-router";
import { localeOf, publicGathering } from "~/common-ground/public.server";
import { acceptsApplications } from "~/common-ground/state";
import { GatheringFacts } from "~/components/common-ground/gathering-facts";
import { CtaBand, labelClass, PageHero, SectionHeading, Steps } from "~/components/site/blocks";
import { useContact } from "~/content/use-settings";
import { getDb } from "~/db";
import { localizePath, useLocale, useT } from "~/i18n";
import { pageMeta, siteBits } from "~/lib/meta";
import type { Route } from "./+types/index";

export const meta = ({ location, matches }: Route.MetaArgs) =>
  pageMeta(location.pathname, "cg.metaTitle", "cg.metaDescription", {
    ...siteBits(matches),
  });

export async function loader({ params }: Route.LoaderArgs) {
  return { gathering: await publicGathering(getDb(), localeOf(params.lang)) };
}

export default function CommonGround({ loaderData }: Route.ComponentProps) {
  const CONTACT = useContact();
  const t = useT();
  const locale = useLocale();
  const g = loaderData.gathering;
  const canApply = g ? acceptsApplications(g.state) : false;

  return (
    <>
      <PageHero label={t("cg.eyebrow")} title={t("cg.title")} intro={t("cg.intro")} overlap />

      {/* The next gathering, across the edge of the dark band */}
      <section
        aria-labelledby="next"
        className="relative z-10 mx-auto -mt-24 w-full max-w-page px-5 sm:-mt-32 sm:px-8"
      >
        <div
          className="animate-rise grid overflow-hidden rounded-sm bg-surface shadow-2xl shadow-stage/25 ring-1 ring-line lg:grid-cols-[3fr_2fr]"
          style={{ animationDelay: "500ms" }}
        >
          <div className="p-6 sm:p-10">
            <h2 id="next" className={`${labelClass} text-brand`}>
              {g ? t("cg.nextTitle") : t("cg.noneTitle")}
            </h2>

            {!g ? (
              <>
                <p className="mt-4 max-w-xl text-ink-muted">{t("cg.noneBody")}</p>
                <a
                  href={CONTACT.whatsappUrl}
                  rel="noopener noreferrer"
                  className="mt-6 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-sm px-5 py-3 text-center font-semibold ring-1 ring-line ring-inset hover:ring-ink sm:w-auto"
                >
                  {t("cg.messageUs")}
                </a>
              </>
            ) : (
              <>
                <p className="mt-4 text-sm font-semibold text-ink-muted">
                  Common Ground #{g.number}
                </p>
                <p className="mt-1 text-2xl font-light tracking-[-0.02em] sm:text-3xl">{g.title}</p>
                {g.topic && <p className="mt-3 max-w-xl text-ink-muted">{g.topic}</p>}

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

                <p className="mt-6 font-semibold" data-state={g.state}>
                  {g.state === "upcoming" && t("cg.stateUpcoming", { date: g.opens })}
                  {g.state === "open" && t("cg.stateOpen", { date: g.closes })}
                  {g.state === "waitlist" && t("cg.stateWaitlist")}
                  {g.state === "full" && t("cg.stateFull")}
                  {g.state === "closed" && t("cg.stateClosed")}
                </p>

                {canApply && (
                  <Link
                    to={localizePath("/common-ground/apply", locale)}
                    className="group mt-6 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-sm bg-ink px-6 py-3 font-semibold text-white transition-colors hover:bg-brand sm:w-auto"
                  >
                    {g.state === "open" ? t("cg.apply") : t("cg.joinWaitlist")}
                    <ArrowRight
                      className="size-4 transition-transform duration-200 group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </Link>
                )}
              </>
            )}
          </div>

          <div className="border-t border-line bg-surface-alt p-6 sm:p-10 lg:border-t-0 lg:border-l">
            <p className={`${labelClass} text-ink-muted`}>{t("cg.prompts")}</p>
            {g && g.prompts.length > 0 ? (
              <ol className="mt-5 grid gap-4">
                {g.prompts.map((p, i) => (
                  <li key={p} className="flex gap-4">
                    <span className="w-6 shrink-0 text-sm font-semibold text-brand">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="text-ink">{p}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-5 text-ink-muted">{t("cg.promptsSoon")}</p>
            )}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section
        aria-labelledby="how"
        className="mx-auto w-full max-w-page px-5 py-20 sm:px-8 sm:py-24"
      >
        <SectionHeading
          id="how"
          label={t("cg.howLabel")}
          title={t("cg.howTitle")}
          className="mb-10 sm:mb-12"
        />
        <Steps steps={[t("cg.how1"), t("cg.how2"), t("cg.how3"), t("cg.how4")]} />
      </section>

      <CtaBand
        label="WhatsApp"
        title={t("cg.questionsTitle")}
        body={t("cg.questionsBody")}
        action={t("cg.messageUs")}
        href={CONTACT.whatsappUrl}
      />
    </>
  );
}

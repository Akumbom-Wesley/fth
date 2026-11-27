import { env } from "cloudflare:workers";
import { data } from "react-router";
import { findByToken } from "~/common-ground/applicant.server";
import { localeOf } from "~/common-ground/public.server";
import { selfSendUrl } from "~/common-ground/self-send";
import { formatBamendaDateTime } from "~/common-ground/time";
import { GatheringFacts } from "~/components/common-ground/gathering-facts";
import { Button } from "~/components/ui/button";
import { getTranslator, useT } from "~/i18n";
import { CONTACT } from "~/lib/contact";
import { pageMeta } from "~/lib/meta";
import type { Route } from "./+types/applicant";

/**
 * An applicant's private page at /a/<code> (ADR 0005). Never cached or
 * indexed, and sends no referrer (see workers/security-headers.ts).
 */
export const meta = ({ location }: Route.MetaArgs) =>
  pageMeta(location.pathname, "status.metaTitle", undefined, { noindex: true });

export async function loader({ params, request }: Route.LoaderArgs) {
  const locale = localeOf(params.lang);
  const view = await findByToken(env.DB, params.token);
  if (!view) return data({ found: false as const }, { status: 404 });
  const g = view.gathering;
  const { origin, pathname } = new URL(request.url);
  const t = getTranslator(locale);
  const message = t("status.selfMessage", { number: g.number, link: `${origin}${pathname}` });
  return {
    found: true as const,
    name: view.name,
    status: view.status,
    position: view.position,
    filmingConsent: view.filmingConsent,
    selfSendUrl: view.phoneE164 ? selfSendUrl(view.phoneE164, message) : null,
    gathering: {
      number: g.number,
      title: locale === "fr" ? g.titleFr : g.titleEn,
      venue: g.venue,
      when: formatBamendaDateTime(g.startsAt, locale),
    },
  };
}

export default function Applicant({ loaderData }: Route.ComponentProps) {
  const t = useT();

  if (!loaderData.found) {
    return (
      <div className="mx-auto w-full max-w-2xl px-5 py-16 sm:px-8 sm:py-24">
        <h1 className="text-3xl font-semibold tracking-tight">{t("status.notFoundTitle")}</h1>
        <p className="mt-4 text-ink-muted">{t("status.notFoundBody")}</p>
        <Button asChild variant="outline" className="mt-8">
          <a href={CONTACT.whatsappUrl} rel="noopener noreferrer">
            {t("cg.messageUs")}
          </a>
        </Button>
      </div>
    );
  }

  const { status, position, gathering: g } = loaderData;
  const headline =
    status === "seated"
      ? t("status.seated")
      : status === "waitlisted"
        ? t("status.waitlisted", { position: position ?? "?" })
        : t("status.cancelled");
  const body =
    status === "seated"
      ? t("status.seatedBody")
      : status === "waitlisted"
        ? t("status.waitlistedBody")
        : t("status.cancelledBody");

  return (
    <div className="mx-auto w-full max-w-2xl px-5 py-12 sm:px-8 sm:py-20">
      <p className="text-ink-muted">{t("status.hello", { name: loaderData.name })}</p>
      <h1
        className={
          status === "seated"
            ? "mt-2 text-3xl font-semibold tracking-tight text-brand sm:text-4xl"
            : "mt-2 text-3xl font-semibold tracking-tight sm:text-4xl"
        }
      >
        {headline}
      </h1>
      <p className="mt-4 text-lg text-ink-muted">{body}</p>

      <section
        aria-labelledby="save"
        className="mt-8 rounded-xl border border-brand/30 bg-brand-tint/50 p-5"
      >
        <h2 id="save" className="font-semibold">
          {t("status.saveTitle")}
        </h2>
        <p className="mt-1 text-sm text-ink-muted">{t("status.saveBody")}</p>
        {loaderData.selfSendUrl && (
          <Button asChild className="mt-4 w-full sm:w-auto">
            <a href={loaderData.selfSendUrl} rel="noopener noreferrer">
              {t("status.selfSend")}
            </a>
          </Button>
        )}
      </section>

      <section
        aria-labelledby="details"
        className="mt-8 rounded-xl border border-line bg-surface p-6"
      >
        <h2
          id="details"
          className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted"
        >
          {t("status.details")}
        </h2>
        <p className="mt-3 text-sm font-semibold text-ink-muted">Common Ground #{g.number}</p>
        <p className="mt-1 text-xl font-semibold tracking-tight">{g.title}</p>
        <GatheringFacts className="mt-5" when={g.when} venue={g.venue} />
        <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-[6rem_1fr]">
          <dt className="font-semibold text-ink-muted">{t("status.filming")}</dt>
          <dd className="-mt-2 sm:mt-0">
            {loaderData.filmingConsent ? t("status.filmingYes") : t("status.filmingNo")}
          </dd>
        </dl>
      </section>

      <Button asChild variant="outline" className="mt-8">
        <a href={CONTACT.whatsappUrl} rel="noopener noreferrer">
          {t("status.questions")}
        </a>
      </Button>
    </div>
  );
}

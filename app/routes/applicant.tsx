import { env } from "cloudflare:workers";
import { data, Form, Link, redirect, useNavigation, useSearchParams } from "react-router";
import { findByToken } from "~/common-ground/applicant.server";
import { d1Sql, hasActiveOffer, respond } from "~/common-ground/lifecycle.server";
import { queueEffects } from "~/common-ground/notify.server";
import { localeOf } from "~/common-ground/public.server";
import { selfSendUrl } from "~/common-ground/self-send";
import { formatBamendaDateTime } from "~/common-ground/time";
import { GatheringFacts } from "~/components/common-ground/gathering-facts";
import { Alert, AlertDescription } from "~/components/ui/alert";
import { Button } from "~/components/ui/button";
import { loadTextOverrides } from "~/content/texts.server";
import { useContact } from "~/content/use-settings";
import { getDb } from "~/db";
import { getTranslator, type MessageKey, useT } from "~/i18n";
import { pageMeta } from "~/lib/meta";
import type { Route } from "./+types/applicant";

/**
 * An applicant's private page at /a/<code> (ADR 0005). Never cached or
 * indexed, and sends no referrer (see workers/security-headers.ts).
 * From Sprint 3 it is also where people confirm, give up a place, or
 * answer a waitlist offer. Everything works without JavaScript.
 */
export const meta = ({ location }: Route.MetaArgs) =>
  pageMeta(location.pathname, "status.metaTitle", undefined, { noindex: true });

/** Where the person stands, in one word. */
type Stage =
  | "seated"
  | "asked"
  | "confirmed"
  | "waitlisted"
  | "offer"
  | "ended_cant_come"
  | "ended_declined"
  | "ended_expired"
  | "ended_no_answer"
  | "ended_team";

export async function loader({ params, request }: Route.LoaderArgs) {
  const locale = localeOf(params.lang);
  const now = new Date();
  const view = await findByToken(env.DB, params.token, now);
  if (!view) return data({ found: false as const }, { status: 404 });
  const g = view.gathering;
  const { origin, pathname } = new URL(request.url);
  const t = getTranslator(locale, await loadTextOverrides(getDb(), false));
  const message = t("status.selfMessage", { number: g.number, link: `${origin}${pathname}` });

  let stage: Stage;
  if (view.status === "seated") {
    stage =
      view.confirmation === "confirmed"
        ? "confirmed"
        : view.confirmation === "requested"
          ? "asked"
          : "seated";
  } else if (view.status === "waitlisted") {
    stage = hasActiveOffer({ status: view.status, offer_expires_at: view.offerExpiresAt }, now)
      ? "offer"
      : "waitlisted";
  } else {
    stage =
      view.endedReason === "cant_come"
        ? "ended_cant_come"
        : view.endedReason === "offer_declined"
          ? "ended_declined"
          : view.endedReason === "offer_expired"
            ? "ended_expired"
            : view.endedReason === "no_answer"
              ? "ended_no_answer"
              : "ended_team";
  }

  return {
    found: true as const,
    name: view.name,
    stage,
    started: Date.parse(g.startsAt) <= now.getTime(),
    position: view.position,
    offerEnds: view.offerExpiresAt ? formatBamendaDateTime(view.offerExpiresAt, locale) : null,
    groupUrl: stage === "confirmed" && g.whatsappGroupUrl ? g.whatsappGroupUrl : null,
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

export async function action({ params, request }: Route.ActionArgs) {
  const now = new Date();
  const view = await findByToken(env.DB, params.token, now);
  if (!view) throw data(null, { status: 404 });
  const form = await request.formData();
  const intent = form.get("intent");
  if (intent !== "coming" && intent !== "cant") throw data(null, { status: 400 });
  if (Date.parse(view.gathering.startsAt) <= now.getTime()) return { failed: true };

  const result = await respond(d1Sql(env.DB), view.applicationId, intent, now);
  if (!result.ok) return { failed: true };
  await queueEffects(getDb(), view.gathering.id, result.effects, null);
  throw redirect(new URL(request.url).pathname);
}

const HEADLINE: Record<Stage, MessageKey> = {
  seated: "status.seated",
  asked: "status.asked",
  confirmed: "status.confirmed",
  waitlisted: "status.waitlisted",
  offer: "status.offer",
  ended_cant_come: "status.endedCantCome",
  ended_declined: "status.endedDeclined",
  ended_expired: "status.endedExpired",
  ended_no_answer: "status.endedNoAnswer",
  ended_team: "status.cancelled",
};

const BODY: Record<Stage, MessageKey> = {
  seated: "status.seatedBody",
  asked: "status.askedBody",
  confirmed: "status.confirmedBody",
  waitlisted: "status.waitlistedBody",
  offer: "status.offerBody",
  ended_cant_come: "status.endedThanks",
  ended_declined: "status.endedThanks",
  ended_expired: "status.endedExpiredBody",
  ended_no_answer: "status.endedNoAnswerBody",
  ended_team: "status.cancelledBody",
};

/** Asks "are you sure?" before giving something up. Works without JavaScript. */
function SureStep({ body }: { body: MessageKey }) {
  const t = useT();
  const busy = useNavigation().state !== "idle";
  return (
    <div className="mt-6 rounded-xl border border-destructive/30 bg-surface p-5">
      <h2 className="font-semibold">{t("status.sureTitle")}</h2>
      <p className="mt-1 text-sm text-ink-muted">{t(body)}</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <Form method="post" replace>
          <Button type="submit" name="intent" value="cant" variant="destructive" disabled={busy}>
            {t("status.yesSure")}
          </Button>
        </Form>
        <Button asChild variant="outline">
          <Link to="." replace>
            {t("status.goBack")}
          </Link>
        </Button>
      </div>
    </div>
  );
}

export default function Applicant({ loaderData, actionData }: Route.ComponentProps) {
  const CONTACT = useContact();
  const t = useT();
  const [params] = useSearchParams();
  const busy = useNavigation().state !== "idle";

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

  const { stage, started, gathering: g } = loaderData;
  const sure = params.get("step") === "cant" && !started;
  const ended = stage.startsWith("ended_");
  const highlight = stage === "confirmed" || stage === "offer" || stage === "seated";

  const sureBody: MessageKey =
    stage === "offer"
      ? "status.sureDecline"
      : stage === "waitlisted"
        ? "status.sureLeave"
        : "status.sureGiveUp";
  const giveUpLabel: MessageKey = stage === "waitlisted" ? "status.leaveWaitlist" : "status.giveUp";

  return (
    <div className="mx-auto w-full max-w-2xl px-5 py-12 sm:px-8 sm:py-20">
      {actionData?.failed && (
        <Alert variant="destructive" className="mb-6">
          <AlertDescription>{t("status.failed")}</AlertDescription>
        </Alert>
      )}

      <p className="text-ink-muted">{t("status.hello", { name: loaderData.name })}</p>
      <h1
        className={
          highlight
            ? "mt-2 text-3xl font-semibold tracking-tight text-brand sm:text-4xl"
            : "mt-2 text-3xl font-semibold tracking-tight sm:text-4xl"
        }
      >
        {t(HEADLINE[stage], { position: loaderData.position ?? "?" })}
      </h1>
      <p className="mt-4 text-lg text-ink-muted">
        {t(BODY[stage], { time: loaderData.offerEnds ?? "" })}
      </p>

      {loaderData.groupUrl && (
        <Button asChild size="lg" className="mt-6 w-full sm:w-auto">
          <a href={loaderData.groupUrl} rel="noopener noreferrer">
            {t("status.groupLink")}
          </a>
        </Button>
      )}

      {!started && !sure && (stage === "asked" || stage === "offer") && (
        <div className="mt-6 grid gap-3 sm:flex">
          <Form method="post" replace>
            <Button
              type="submit"
              name="intent"
              value="coming"
              size="lg"
              disabled={busy}
              className="w-full sm:w-auto"
            >
              {stage === "offer" ? t("status.accept") : t("status.coming")}
            </Button>
          </Form>
          <Button asChild variant="outline" size="lg" className="w-full sm:w-auto">
            <Link to="?step=cant" replace>
              {stage === "offer" ? t("status.decline") : t("status.cantCome")}
            </Link>
          </Button>
        </div>
      )}

      {sure && !ended && <SureStep body={sureBody} />}

      {!ended && (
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
      )}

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

      <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
        <Button asChild variant="outline">
          <a href={CONTACT.whatsappUrl} rel="noopener noreferrer">
            {t("status.questions")}
          </a>
        </Button>
        {!started &&
          !sure &&
          (stage === "seated" || stage === "confirmed" || stage === "waitlisted") && (
            <Link
              to="?step=cant"
              replace
              className="inline-flex min-h-11 items-center text-sm font-semibold text-ink-muted underline hover:text-destructive"
            >
              {t(giveUpLabel)}
            </Link>
          )}
      </div>
    </div>
  );
}

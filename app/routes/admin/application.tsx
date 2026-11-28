import { env } from "cloudflare:workers";
import { asc, desc, eq } from "drizzle-orm";
import { data, Form, Link, redirect, useNavigation } from "react-router";
import { teamMemberContext } from "~/auth/session.server";
import { d1Sql, hasActiveOffer, teamAction } from "~/common-ground/lifecycle.server";
import { queueEffects } from "~/common-ground/notify.server";
import { formatBamendaDateTime } from "~/common-ground/time";
import { ApplicationStatus } from "~/components/admin/application-status";
import { Alert, AlertDescription } from "~/components/ui/alert";
import { Button } from "~/components/ui/button";
import { getDb, schema } from "~/db";
import { logAudit, requestIp } from "~/lib/audit.server";
import type { Route } from "./+types/application";

export const meta = () => [{ title: "Application | Team" }];

const EVENTS: Record<string, string> = {
  asked_to_confirm: "Asked to confirm",
  confirmed: "Confirmed they're coming",
  confirmed_by_team: "Marked confirmed by the team",
  cant_come: "Said they can't come",
  offered: "Offered a freed place",
  offered_by_team: "Offered a place by the team",
  accepted_offer: "Accepted the offered place",
  declined_offer: "Said no to the offered place",
  offer_expired: "Offer ended without an answer",
  released_no_answer: "Place released: no answer by the deadline",
  cancelled_by_team: "Cancelled by the team",
};

const MESSAGE_STATUS: Record<string, string> = {
  queued: "Waiting in the queue",
  opened: "Opened in WhatsApp",
  sent: "Sent",
  skipped: "Skipped",
  not_on_whatsapp: "Not on WhatsApp",
};

const when = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Douala",
  }).format(new Date(iso));

export async function loader({ params, request, context }: Route.LoaderArgs) {
  const db = getDb();
  const a = schema.applications;
  const [row] = await db
    .select({
      id: a.id,
      name: a.name,
      status: a.status,
      confirmation: a.confirmation,
      offerExpiresAt: a.offerExpiresAt,
      endedReason: a.endedReason,
      filmingConsent: a.filmingConsent,
      occupation: a.occupation,
      language: a.language,
      createdAt: a.createdAt,
      phone: schema.people.phoneE164,
      gatheringId: schema.gatherings.id,
      number: schema.gatherings.number,
      title: schema.gatherings.titleEn,
      startsAt: schema.gatherings.startsAt,
    })
    .from(a)
    .innerJoin(schema.people, eq(schema.people.id, a.personId))
    .innerJoin(schema.gatherings, eq(schema.gatherings.id, a.gatheringId))
    .where(eq(a.id, params.id))
    .limit(1);
  if (!row) throw data(null, { status: 404 });

  const [events, messages] = await Promise.all([
    db
      .select({
        at: schema.applicationEvents.at,
        event: schema.applicationEvents.event,
        actorType: schema.applicationEvents.actorType,
        memberName: schema.teamMembers.name,
      })
      .from(schema.applicationEvents)
      .leftJoin(schema.teamMembers, eq(schema.teamMembers.id, schema.applicationEvents.actorId))
      .where(eq(schema.applicationEvents.applicationId, row.id))
      .orderBy(asc(schema.applicationEvents.id)),
    db
      .select({
        createdAt: schema.outboundMessages.createdAt,
        status: schema.outboundMessages.status,
        label: schema.messageTemplates.label,
      })
      .from(schema.outboundMessages)
      .innerJoin(
        schema.messageTemplates,
        eq(schema.messageTemplates.key, schema.outboundMessages.templateKey),
      )
      .where(eq(schema.outboundMessages.applicationId, row.id))
      .orderBy(desc(schema.outboundMessages.createdAt)),
  ]);

  // Viewing personal data is recorded (ADR 0004).
  const member = context.get(teamMemberContext);
  await logAudit(db, {
    actorType: "team",
    actorId: member?.id,
    action: "application.viewed",
    targetType: "application",
    targetId: row.id,
    ip: requestIp(request),
  });

  const now = new Date();
  const started = Date.parse(row.startsAt) <= now.getTime();
  const offered = hasActiveOffer({ status: row.status, offer_expires_at: row.offerExpiresAt }, now);
  return {
    a: {
      ...row,
      applied: when(row.createdAt),
      gatheringWhen: formatBamendaDateTime(row.startsAt, "en"),
      offerEnds: row.offerExpiresAt ? when(row.offerExpiresAt) : null,
    },
    can: {
      cancel: !started && row.status !== "cancelled",
      confirm: !started && row.status === "seated" && row.confirmation !== "confirmed",
      offer: !started && row.status === "waitlisted" && !offered,
    },
    history: [
      { at: row.createdAt, text: "Applied" },
      ...events.map((e) => ({
        at: e.at,
        text: `${EVENTS[e.event] ?? e.event}${e.memberName ? ` (${e.memberName})` : e.actorType === "system" ? " (automatic)" : ""}`,
      })),
    ].map((h) => ({ ...h, at: when(h.at) })),
    messages: messages.map((m) => ({
      at: when(m.createdAt),
      label: m.label,
      status: MESSAGE_STATUS[m.status] ?? m.status,
    })),
  };
}

export async function action({ request, params, context }: Route.ActionArgs) {
  const member = context.get(teamMemberContext);
  if (!member) throw redirect("/auth/sign-in");
  const intent = String((await request.formData()).get("intent") ?? "");
  if (intent !== "cancel" && intent !== "confirm" && intent !== "offer") {
    throw data(null, { status: 400 });
  }
  const db = getDb();
  const [app] = await db
    .select({ gatheringId: schema.applications.gatheringId })
    .from(schema.applications)
    .where(eq(schema.applications.id, params.id))
    .limit(1);
  if (!app) throw data(null, { status: 404 });

  const result = await teamAction(d1Sql(env.DB), params.id, intent, member.id, new Date());
  if (!result.ok) {
    return {
      error:
        intent === "offer"
          ? "No place is free right now, or they already have an offer."
          : "That didn't work, maybe because something changed. The page shows the latest.",
    };
  }
  await queueEffects(db, app.gatheringId, result.effects, member.id);
  await logAudit(db, {
    actorType: "team",
    actorId: member.id,
    action: `application.${intent === "cancel" ? "cancelled" : intent === "confirm" ? "confirmed" : "offered"}`,
    targetType: "application",
    targetId: params.id,
    details: { offersMade: result.effects.offers.length },
    ip: requestIp(request),
  });
  throw redirect(`/admin/applications/${params.id}`);
}

export default function ApplicationPage({ loaderData, actionData }: Route.ComponentProps) {
  const { a, can, history, messages } = loaderData;
  const busy = useNavigation().state !== "idle";

  return (
    <div className="max-w-3xl">
      <Link
        to={`/admin/gatherings/${a.gatheringId}`}
        className="text-sm font-semibold text-brand hover:underline"
      >
        Common Ground #{a.number}
      </Link>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-semibold tracking-tight">{a.name}</h1>
        <ApplicationStatus a={a} />
      </div>
      <p className="mt-2 font-mono text-sm text-ink-muted">
        {a.phone} · {a.language === "fr" ? "French" : "English"} · filming{" "}
        {a.filmingConsent ? "yes" : "no"}
      </p>
      <p className="text-sm text-ink-muted">
        {a.title}, {a.gatheringWhen}
      </p>

      {actionData?.error && (
        <Alert variant="destructive" className="mt-6">
          <AlertDescription>{actionData.error}</AlertDescription>
        </Alert>
      )}

      {(can.cancel || can.confirm || can.offer) && (
        <Form method="post" className="mt-6 flex flex-wrap gap-2">
          {can.confirm && (
            <Button type="submit" name="intent" value="confirm" size="sm" disabled={busy}>
              Mark as confirmed
            </Button>
          )}
          {can.offer && (
            <Button type="submit" name="intent" value="offer" size="sm" disabled={busy}>
              Offer a place now
            </Button>
          )}
          {can.cancel && (
            <Button
              type="submit"
              name="intent"
              value="cancel"
              variant="outline"
              size="sm"
              disabled={busy}
            >
              Cancel this application
            </Button>
          )}
        </Form>
      )}
      <p className="mt-2 text-xs text-ink-muted">
        Cancelling someone with a place, or with an offer, offers it to the next person on the
        waitlist.
      </p>

      <h2 className="mt-10 text-xl font-semibold tracking-tight">History</h2>
      <ol className="mt-4 grid gap-2">
        {history.map((h, i) => (
          <li
            // biome-ignore lint/suspicious/noArrayIndexKey: the list never reorders
            key={i}
            className="flex gap-4 rounded-lg border border-line bg-surface px-4 py-3 text-sm"
          >
            <span className="w-28 shrink-0 text-ink-muted">{h.at}</span>
            <span>{h.text}</span>
          </li>
        ))}
      </ol>

      <h2 className="mt-10 text-xl font-semibold tracking-tight">Messages</h2>
      {messages.length === 0 ? (
        <p className="mt-4 text-sm text-ink-muted">No messages yet.</p>
      ) : (
        <ul className="mt-4 grid gap-2">
          {messages.map((m, i) => (
            <li
              // biome-ignore lint/suspicious/noArrayIndexKey: the list never reorders
              key={i}
              className="flex flex-wrap justify-between gap-2 rounded-lg border border-line bg-surface px-4 py-3 text-sm"
            >
              <span>
                <span className="text-ink-muted">{m.at}</span> · {m.label}
              </span>
              <span className="text-ink-muted">{m.status}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

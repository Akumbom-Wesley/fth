import { env } from "cloudflare:workers";
import { and, eq } from "drizzle-orm";
import { data, Form, Link, redirect, useNavigation } from "react-router";
import { linkKey } from "~/auth/link-key.server";
import { teamMemberContext } from "~/auth/session.server";
import {
  countsFor,
  getGathering,
  listApplications,
  reissueApplicationLink,
} from "~/common-ground/gatherings.server";
import { runHourlyCheck } from "~/common-ground/hourly.server";
import { d1Sql, startConfirmations } from "~/common-ground/lifecycle.server";
import { queueEffects } from "~/common-ground/notify.server";
import { gatheringState } from "~/common-ground/state";
import { formatBamendaDateTime } from "~/common-ground/time";
import { ApplicationStatus } from "~/components/admin/application-status";
import { StateBadge } from "~/components/admin/state-badge";
import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import { getDb, schema } from "~/db";
import { logAudit, requestIp } from "~/lib/audit.server";
import { queueForApplications } from "~/messages/queue.server";
import type { Route } from "./+types/detail";

const OCCUPATION: Record<string, string> = {
  student: "Student",
  working: "Working",
  looking: "Looking for work",
  other: "Other",
};

const timeFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Africa/Douala",
});

export async function loader({ params, request, context }: Route.LoaderArgs) {
  const db = getDb();
  const g = await getGathering(db, params.id);
  if (!g) throw data(null, { status: 404 });
  const [counts, applications] = await Promise.all([
    countsFor(db, g.id),
    listApplications(db, g.id),
  ]);

  // Viewing personal data is recorded (ADR 0004).
  const member = context.get(teamMemberContext);
  await logAudit(db, {
    actorType: "team",
    actorId: member?.id,
    action: "applications.viewed",
    targetType: "gathering",
    targetId: g.id,
    details: { number: g.number, count: applications.length },
    ip: requestIp(request),
  });

  let waitlistPosition = 0;
  return {
    gathering: {
      id: g.id,
      number: g.number,
      title: g.titleEn,
      venue: g.venue,
      when: formatBamendaDateTime(g.startsAt, "en"),
      opens: formatBamendaDateTime(g.applicationsOpenAt, "en"),
      closes: formatBamendaDateTime(g.applicationsCloseAt, "en"),
      capacity: g.capacity,
      waitlistLimit: g.waitlistLimit,
      state: gatheringState(g, counts),
      policy: g.noAnswerPolicy,
      hasGroup: Boolean(g.whatsappGroupUrl),
      confirmationsStarted: g.confirmationsStartedAt
        ? formatBamendaDateTime(g.confirmationsStartedAt, "en")
        : null,
      started: Date.parse(g.startsAt) <= Date.now(),
    },
    counts,
    confirmedCount: applications.filter(
      (a) => a.status === "seated" && a.confirmation === "confirmed",
    ).length,
    consentCount: applications.filter((a) => a.filmingConsent && a.status !== "cancelled").length,
    applications: applications.map((a) => ({
      ...a,
      applied: timeFormat.format(new Date(a.createdAt)),
      position: a.status === "waitlisted" && !a.offerExpiresAt ? ++waitlistPosition : null,
      offerEnds: a.offerExpiresAt ? timeFormat.format(new Date(a.offerExpiresAt)) : null,
    })),
  };
}

export async function action({ request, params, context }: Route.ActionArgs) {
  const member = context.get(teamMemberContext);
  if (!member) throw redirect("/auth/sign-in");
  const form = await request.formData();
  const intent = String(form.get("intent") ?? "replaceLink");
  const applicationId = String(form.get("applicationId") ?? "");
  const db = getDb();
  const g = await getGathering(db, params.id);
  if (!g) throw data(null, { status: 404 });

  // Sprint 3: ask to confirm now, or run the hourly check by hand.
  if (intent === "askConfirm") {
    const effects = await startConfirmations(d1Sql(env.DB), g.id, new Date(), {
      type: "team",
      id: member.id,
    });
    await queueEffects(db, g.id, effects, member.id);
    await logAudit(db, {
      actorType: "team",
      actorId: member.id,
      action: "gathering.confirmations_started",
      targetType: "gathering",
      targetId: g.id,
      details: { asked: effects.confirmRequests.length },
      ip: requestIp(request),
    });
    return {
      notice: `Asked ${effects.confirmRequests.length} people to confirm. Their messages are in the send queue.`,
    };
  }
  if (intent === "hourly") {
    const results = await runHourlyCheck(new Date(), member.id);
    const e = results.get(g.id);
    return {
      notice: e
        ? `Done. Asked ${e.confirmRequests.length} to confirm, offered ${e.offers.length} places. Messages are in the send queue.`
        : "Done. Nothing needed doing right now.",
    };
  }

  // Queue the "private link" message for one, some or everyone (ADR 0016).
  if (intent === "queueOne" || intent === "queueSelected" || intent === "queueAll") {
    let ids: string[];
    if (intent === "queueOne") ids = [applicationId];
    else if (intent === "queueSelected") ids = form.getAll("selected").map(String);
    else {
      const all = await listApplications(db, g.id);
      ids = all.filter((a) => a.status !== "cancelled").map((a) => a.id);
    }
    if (ids.length === 0) return { error: "Tick at least one person first." };
    const result = await queueForApplications(db, {
      gatheringId: g.id,
      applicationIds: ids,
      templateKey: "cg_link",
      createdBy: member.id,
      batchLabel: `Private links, Common Ground #${g.number}`,
    });
    await logAudit(db, {
      actorType: "team",
      actorId: member.id,
      action: "messages.queued",
      targetType: "gathering",
      targetId: g.id,
      details: { template: "cg_link", queued: result.queued, alreadyQueued: result.alreadyQueued },
      ip: requestIp(request),
    });
    if (intent === "queueOne" && result.queued === 1) throw redirect("/admin/queue");
    return { queued: result };
  }

  const [app] = await db
    .select({
      id: schema.applications.id,
      name: schema.applications.name,
      language: schema.applications.language,
    })
    .from(schema.applications)
    .where(
      and(eq(schema.applications.id, applicationId), eq(schema.applications.gatheringId, g.id)),
    )
    .limit(1);
  if (!app) return { error: "That application was not found." };

  const token = await reissueApplicationLink(db, app.id, g.startsAt, linkKey());
  await logAudit(db, {
    actorType: "team",
    actorId: member.id,
    action: "access_link.reissued",
    targetType: "application",
    targetId: app.id,
    ip: requestIp(request),
  });
  const origin = new URL(request.url).origin;
  return {
    link: { name: app.name, url: `${origin}${app.language === "fr" ? "/fr" : ""}/a/${token}` },
  };
}

export default function GatheringDetail({ loaderData, actionData }: Route.ComponentProps) {
  const { gathering: g, counts, applications, consentCount } = loaderData;
  const busy = useNavigation().state === "submitting";

  return (
    <div>
      <Link to="/admin/gatherings" className="text-sm font-semibold text-brand hover:underline">
        All gatherings
      </Link>
      <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">
            Common Ground #{g.number}
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">{g.title}</h1>
          <p className="mt-2 text-ink-muted">
            {g.when}
            {g.venue ? ` · ${g.venue}` : ""}
          </p>
          <p className="text-sm text-ink-muted">
            Applications: {g.opens} to {g.closes}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <StateBadge state={g.state} />
          <Button asChild variant="outline" size="sm">
            <Link to={`/admin/gatherings/${g.id}/edit`}>Edit</Link>
          </Button>
        </div>
      </div>

      <dl className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["Places", `${counts.seated} / ${g.capacity}`],
          ["Confirmed", String(loaderData.confirmedCount)],
          ["Waitlist", `${counts.waitlisted} / ${g.waitlistLimit}`],
          ["Happy to be filmed", String(consentCount)],
        ].map(([label, value]) => (
          <div key={label} className="rounded-lg border border-line bg-surface p-4">
            <dt className="text-xs font-semibold uppercase tracking-[0.1em] text-ink-muted">
              {label}
            </dt>
            <dd className="mt-1 text-2xl font-semibold">{value}</dd>
          </div>
        ))}
      </dl>

      {!g.started && (
        <section className="mt-6 rounded-lg border border-line bg-surface p-4 text-sm">
          <p className="text-ink-muted">
            {g.confirmationsStarted
              ? `Confirmations started ${g.confirmationsStarted}.`
              : "Everyone with a place is asked to confirm 48 hours before."}{" "}
            No answer by the day before at 18:00:{" "}
            <strong>
              {g.policy === "release" ? "place goes to the waitlist" : "the team decides"}
            </strong>
            .{!g.hasGroup && " No WhatsApp group link yet (add it in Edit)."}
          </p>
          <Form method="post" className="mt-3 flex flex-wrap gap-2">
            {!g.confirmationsStarted && (
              <Button type="submit" name="intent" value="askConfirm" size="sm" disabled={busy}>
                Ask everyone to confirm now
              </Button>
            )}
            <Button
              type="submit"
              name="intent"
              value="hourly"
              variant="outline"
              size="sm"
              disabled={busy}
            >
              Run the hourly check now
            </Button>
          </Form>
        </section>
      )}

      {actionData && "notice" in actionData && actionData.notice && (
        <Alert className="mt-8">
          <AlertDescription>
            {actionData.notice}{" "}
            <Link to="/admin/queue" className="font-semibold text-brand underline">
              Open the send queue
            </Link>
          </AlertDescription>
        </Alert>
      )}

      {actionData && "link" in actionData && actionData.link && (
        <Alert className="mt-8">
          <AlertTitle>New private link for {actionData.link.name}</AlertTitle>
          <AlertDescription>
            <p>Send this on WhatsApp. Their old link no longer works. It won't be shown again.</p>
            <Input
              readOnly
              value={actionData.link.url}
              className="mt-3 font-mono text-sm"
              aria-label="Private link"
            />
          </AlertDescription>
        </Alert>
      )}
      {actionData && "queued" in actionData && actionData.queued && (
        <Alert className="mt-8">
          <AlertTitle>
            {actionData.queued.queued === 0
              ? "Nothing new to queue"
              : `Queued ${actionData.queued.queued} message${actionData.queued.queued === 1 ? "" : "s"}`}
          </AlertTitle>
          <AlertDescription>
            {actionData.queued.alreadyQueued > 0 && (
              <p>
                {actionData.queued.alreadyQueued} already had this message waiting, so they were
                skipped.
              </p>
            )}
            <Link
              to="/admin/queue"
              className="mt-1 inline-block font-semibold text-brand underline"
            >
              Open the send queue
            </Link>
          </AlertDescription>
        </Alert>
      )}
      {actionData && "error" in actionData && (
        <Alert variant="destructive" className="mt-8">
          <AlertDescription>{actionData.error}</AlertDescription>
        </Alert>
      )}

      <div className="mt-10 flex flex-wrap items-end justify-between gap-3">
        <h2 className="text-xl font-semibold tracking-tight">Applications</h2>
        {applications.length > 0 && (
          <Form method="post" id="bulk" className="flex flex-wrap gap-2">
            <Button
              type="submit"
              name="intent"
              value="queueSelected"
              variant="outline"
              size="sm"
              disabled={busy}
            >
              Send links to ticked
            </Button>
            <Button
              type="submit"
              name="intent"
              value="queueAll"
              variant="outline"
              size="sm"
              disabled={busy}
            >
              Send links to everyone
            </Button>
          </Form>
        )}
      </div>
      {applications.length === 0 ? (
        <p className="mt-4 rounded-lg border border-dashed border-line bg-surface p-8 text-center text-ink-muted">
          No applications yet.
        </p>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-lg border border-line bg-surface">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10">
                  <span className="sr-only">Tick</span>
                </TableHead>
                <TableHead>Name</TableHead>
                <TableHead>WhatsApp</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Filming</TableHead>
                <TableHead>Does</TableHead>
                <TableHead>Applied</TableHead>
                <TableHead>
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {applications.map((a) => (
                <TableRow key={a.id}>
                  <TableCell>
                    <input
                      type="checkbox"
                      name="selected"
                      value={a.id}
                      form="bulk"
                      aria-label={`Tick ${a.name}`}
                      className="size-5 accent-brand"
                    />
                  </TableCell>
                  <TableCell className="font-medium">
                    <Link to={`/admin/applications/${a.id}`} className="text-brand hover:underline">
                      {a.name}
                    </Link>
                    {a.language === "fr" && <span className="ml-2 text-xs text-ink-muted">FR</span>}
                  </TableCell>
                  <TableCell className="whitespace-nowrap font-mono text-sm">{a.phone}</TableCell>
                  <TableCell>
                    <ApplicationStatus a={a} />
                  </TableCell>
                  <TableCell>{a.filmingConsent ? "Yes" : "No"}</TableCell>
                  <TableCell className="text-ink-muted">
                    {a.occupation ? OCCUPATION[a.occupation] : ""}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-ink-muted">{a.applied}</TableCell>
                  <TableCell>
                    <Form method="post" className="flex gap-1">
                      <input type="hidden" name="applicationId" value={a.id} />
                      <Button
                        type="submit"
                        name="intent"
                        value="queueOne"
                        variant="ghost"
                        size="sm"
                        disabled={busy}
                      >
                        Send link
                      </Button>
                      <Button
                        type="submit"
                        name="intent"
                        value="replaceLink"
                        variant="ghost"
                        size="sm"
                        disabled={busy}
                        title="Use if a link was shared with someone else. The old link stops working."
                      >
                        Replace link
                      </Button>
                    </Form>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}

import { eq } from "drizzle-orm";
import { data, Form, Link, redirect, useFetcher, useNavigation } from "react-router";
import { linkKey } from "~/auth/link-key.server";
import { teamMemberContext } from "~/auth/session.server";
import { reissueApplicationLink } from "~/common-ground/gatherings.server";
import { Empty, Page, PageHeader, Panel } from "~/components/admin/panel";
import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert";
import { Button } from "~/components/ui/button";
import { getDb, schema } from "~/db";
import { logAudit, requestIp } from "~/lib/audit.server";
import { cn } from "~/lib/utils";
import {
  currentLinkCode,
  markDone,
  markOpened,
  nextMessage,
  openBatches,
  privateLinkUrl,
  queueCounts,
} from "~/messages/queue.server";
import { renderMessage, waLink } from "~/messages/render";
import type { Route } from "./+types/queue";

export const meta = () => [{ title: "Send queue | Team" }];

export async function loader({ request }: Route.LoaderArgs) {
  const db = getDb();
  const [m, counts, batches] = await Promise.all([
    nextMessage(db),
    queueCounts(db),
    openBatches(db),
  ]);
  if (!m) return { message: null, counts, batches };

  // Fill in {link} only now, for this one message.
  let linkMissing = false;
  let vars: Record<string, string> = {};
  if (m.body.includes("{link}")) {
    const scope = m.applicationId
      ? ({ type: "application", id: m.applicationId } as const)
      : m.guestId
        ? ({ type: "guest", id: m.guestId } as const)
        : null;
    const code = scope ? await currentLinkCode(db, scope, linkKey()) : null;
    if (code && scope) {
      vars = { link: privateLinkUrl(new URL(request.url).origin, m.language, code, scope.type) };
    } else {
      linkMissing = true;
    }
  }
  const text = renderMessage(m.body, vars);
  return {
    message: {
      id: m.id,
      status: m.status,
      name: m.name,
      phone: m.phone,
      templateLabel: m.templateLabel,
      batchLabel: m.batchLabel,
      language: m.language,
      text,
      linkMissing,
      href: !linkMissing && m.phone ? waLink(m.phone, text) : null,
    },
    counts,
    batches,
  };
}

export async function action({ request, context }: Route.ActionArgs) {
  const member = context.get(teamMemberContext);
  if (!member) throw redirect("/auth/sign-in");
  const form = await request.formData();
  const id = String(form.get("id") ?? "");
  const intent = String(form.get("intent") ?? "");
  const db = getDb();

  if (intent === "opened") {
    await markOpened(db, id);
    return { ok: true };
  }
  if (intent === "sent" || intent === "skipped" || intent === "not_on_whatsapp") {
    await markDone(db, id, intent, member.id);
    throw redirect("/admin/queue");
  }
  if (intent === "newLink") {
    // The old link can't be unlocked, so make a new one. The old one stops working.
    const [row] = await db
      .select({ applicationId: schema.applications.id, startsAt: schema.gatherings.startsAt })
      .from(schema.outboundMessages)
      .innerJoin(
        schema.applications,
        eq(schema.applications.id, schema.outboundMessages.applicationId),
      )
      .innerJoin(schema.gatherings, eq(schema.gatherings.id, schema.applications.gatheringId))
      .where(eq(schema.outboundMessages.id, id))
      .limit(1);
    if (!row) throw data(null, { status: 404 });
    await reissueApplicationLink(db, row.applicationId, row.startsAt, linkKey());
    await logAudit(db, {
      actorType: "team",
      actorId: member.id,
      action: "access_link.reissued",
      targetType: "application",
      targetId: row.applicationId,
      ip: requestIp(request),
    });
    throw redirect("/admin/queue");
  }
  throw data(null, { status: 400 });
}

const RESULTS = [
  { intent: "sent", label: "Sent", variant: "default" },
  { intent: "not_on_whatsapp", label: "Not on WhatsApp", variant: "outline" },
  { intent: "skipped", label: "Skip", variant: "ghost" },
] as const;

export default function Queue({ loaderData }: Route.ComponentProps) {
  const { message: m, counts, batches } = loaderData;
  const opened = useFetcher();
  const busy = useNavigation().state !== "idle";

  return (
    <Page width="wide">
      <PageHeader
        title="Send queue"
        description={
          counts.waiting === 0
            ? "Nothing waiting."
            : `${counts.waiting} message${counts.waiting === 1 ? "" : "s"} waiting. Works best on the phone with the FTH WhatsApp.`
        }
      />

      <div
        className={cn(
          "grid gap-6",
          batches.length > 0 && "lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start",
        )}
      >
        {!m ? (
          <Empty>
            All done. Queue messages from a{" "}
            <Link to="/admin/gatherings" className="font-semibold text-brand underline">
              gathering's page
            </Link>
            .
          </Empty>
        ) : (
          <Panel
            title={
              <>
                <span className="block text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">
                  {m.templateLabel}
                  {m.batchLabel ? ` · ${m.batchLabel}` : ""}
                </span>
                <span className="mt-1 block text-xl wrap-break-word">{m.name}</span>
              </>
            }
            description={
              <span className="font-mono">
                {m.phone} {m.language === "fr" ? "· French" : "· English"}
              </span>
            }
          >
            <p className="whitespace-pre-wrap wrap-break-word rounded-md bg-surface-alt p-4 text-sm">
              {m.text}
            </p>

            {m.linkMissing ? (
              <Alert variant="destructive">
                <AlertTitle>This person's link can't be resent</AlertTitle>
                <AlertDescription>
                  <p>
                    It was made before links could be resent, or it has expired. Make a new one to
                    send. Their old link will stop working.
                  </p>
                  <Form method="post" className="mt-3">
                    <input type="hidden" name="id" value={m.id} />
                    <Button type="submit" name="intent" value="newLink" size="sm" disabled={busy}>
                      Make a new link
                    </Button>
                  </Form>
                </AlertDescription>
              </Alert>
            ) : (
              m.href && (
                <Button asChild size="lg" className="w-full">
                  <a
                    href={m.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() =>
                      opened.submit({ intent: "opened", id: m.id }, { method: "post" })
                    }
                  >
                    Open WhatsApp
                  </a>
                </Button>
              )
            )}

            <div className="grid gap-3 border-line border-t pt-5">
              <p className="text-sm font-medium">
                {m.status === "opened" ? "You opened WhatsApp. What happened?" : "After sending:"}
              </p>
              <Form method="post" className="grid grid-cols-3 gap-2">
                <input type="hidden" name="id" value={m.id} />
                {RESULTS.map((r) => (
                  <Button
                    key={r.intent}
                    type="submit"
                    name="intent"
                    value={r.intent}
                    variant={r.variant}
                    disabled={busy}
                    className="min-w-0 px-2"
                  >
                    <span className="truncate">{r.label}</span>
                  </Button>
                ))}
              </Form>
            </div>
          </Panel>
        )}

        {batches.length > 0 && (
          <Panel title="Batches" flush>
            <ul className="divide-y divide-line">
              {batches.map((b) => (
                <li key={b.id} className="grid gap-2 px-5 py-4 text-sm sm:px-6">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="min-w-0 font-semibold wrap-break-word">{b.label}</span>
                    <span className="shrink-0 text-ink-muted">
                      {b.done} of {b.total} done
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-surface-alt">
                    <div
                      className="h-full rounded-full bg-brand"
                      style={{ width: `${Math.round((b.done / b.total) * 100)}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </Panel>
        )}
      </div>
    </Page>
  );
}

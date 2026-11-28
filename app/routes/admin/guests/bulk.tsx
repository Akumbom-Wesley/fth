import { Form, Link, redirect, useNavigation } from "react-router";
import { teamMemberContext } from "~/auth/session.server";
import { Alert, AlertDescription } from "~/components/ui/alert";
import { Button } from "~/components/ui/button";
import { Textarea } from "~/components/ui/textarea";
import { getDb } from "~/db";
import { logAudit, requestIp } from "~/lib/audit.server";
import { parseRecipients } from "~/podcast/pipeline";
import { type CheckedRow, checkBulk, confirmBulk } from "~/podcast/pipeline.server";
import type { Route } from "./+types/bulk";

export const meta = () => [{ title: "Bulk requests | Team" }];

const TEMPLATE = "guest_request_batch";
const MAX_ROWS = 100;

export async function action({ request, context }: Route.ActionArgs) {
  const member = context.get(teamMemberContext);
  if (!member) throw redirect("/auth/sign-in");
  const form = await request.formData();
  const text = String(form.get("rows") ?? "");
  const rows = parseRecipients(text).slice(0, MAX_ROWS);
  const db = getDb();
  if (rows.length === 0) return { step: "paste" as const, text, error: "Paste at least one row." };
  const checked = await checkBulk(db, rows, TEMPLATE);

  if (form.get("intent") === "confirm") {
    const include = new Set(form.getAll("include").map(Number));
    const chosen = checked.filter((r) => include.has(r.line) && !r.blocked);
    if (chosen.length === 0) {
      return { step: "review" as const, text, checked, error: "Tick at least one person." };
    }
    const label = `Guest requests, ${new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Africa/Douala" }).format(new Date())}`;
    const result = await confirmBulk(db, chosen, {
      templateKey: TEMPLATE,
      createdBy: member.id,
      batchLabel: label,
    });
    await logAudit(db, {
      actorType: "team",
      actorId: member.id,
      action: "guest.bulk_requests",
      details: { queued: result.queued, skipped: result.skipped },
      ip: requestIp(request),
    });
    throw redirect("/admin/queue");
  }
  return { step: "review" as const, text, checked };
}

function Row({ r }: { r: CheckedRow }) {
  return (
    <li className="grid gap-3 rounded-md border border-line bg-surface p-4 sm:grid-cols-[auto_1fr]">
      <input
        type="checkbox"
        name="include"
        value={r.line}
        defaultChecked={!r.blocked && !r.warning}
        disabled={Boolean(r.blocked)}
        aria-label={`Send to ${r.name || `line ${r.line}`}`}
        className="mt-1 size-5 accent-brand"
      />
      <div className="min-w-0">
        <p className="font-semibold">
          {r.name || <span className="text-ink-muted">No name</span>}
          <span className="ml-2 font-mono text-sm font-normal text-ink-muted">
            {r.e164 ?? r.phone}
          </span>
          <span className="ml-2 text-xs uppercase text-ink-muted">{r.language}</span>
        </p>
        {r.role && <p className="text-sm text-ink-muted">{r.role}</p>}
        {r.blocked && (
          <p className="mt-1 text-sm text-destructive">
            Line {r.line}: {r.blocked}
          </p>
        )}
        {r.warning && (
          <p className="mt-1 text-sm text-amber-700">{r.warning} Ticking sends anyway.</p>
        )}
        {!r.blocked && (
          <details className="mt-2 text-sm">
            <summary className="cursor-pointer font-semibold text-brand">Preview message</summary>
            <p className="mt-2 rounded-md bg-surface-alt p-3 whitespace-pre-wrap">{r.preview}</p>
          </details>
        )}
      </div>
    </li>
  );
}

export default function BulkRequests({ actionData }: Route.ComponentProps) {
  const busy = useNavigation().state !== "idle";
  const review = actionData?.step === "review" ? actionData : null;
  const sendable = review?.checked.filter((r) => !r.blocked).length ?? 0;

  return (
    <div className="max-w-3xl">
      <Link to="/admin/guests" className="text-sm font-semibold text-brand hover:underline">
        All guests
      </Link>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight">Bulk requests</h1>
      <p className="mt-2 text-ink-muted">
        Send the guest request to many people at once. Each person gets their own message, by name,
        in their language, through the{" "}
        <Link to="/admin/queue" className="font-semibold text-brand underline">
          send queue
        </Link>
        . Edit the wording in{" "}
        <Link
          to="/admin/messages/guest_request_batch"
          className="font-semibold text-brand underline"
        >
          Messages
        </Link>
        .
      </p>

      {actionData?.error && (
        <Alert variant="destructive" className="mt-6">
          <AlertDescription>{actionData.error}</AlertDescription>
        </Alert>
      )}

      <Form method="post" className="mt-8 grid gap-4">
        <label htmlFor="rows" className="text-sm font-semibold">
          One person per line: name, WhatsApp number, role (optional), language (optional, en or fr)
        </label>
        <Textarea
          id="rows"
          name="rows"
          rows={review ? 4 : 10}
          defaultValue={actionData?.text}
          placeholder={
            "Che Dilan Achidi, 677 12 34 56, Founder AFRIQ\nJane Doe, +237 699 00 00 00, , fr"
          }
          className="font-mono text-sm"
        />
        <p className="text-xs text-ink-muted">
          You can also paste columns straight from a spreadsheet. Up to {MAX_ROWS} people at a time.
        </p>
        <div>
          <Button
            type="submit"
            name="intent"
            value="check"
            variant={review ? "outline" : "default"}
            disabled={busy}
          >
            {review ? "Check again" : "Check the list"}
          </Button>
        </div>

        {review && (
          <section className="mt-6 grid gap-3">
            <h2 className="text-xl font-semibold tracking-tight">
              {sendable} of {review.checked.length} can be sent
            </h2>
            <p className="text-sm text-ink-muted">
              New people are added to the pipeline as prospects, then move to Request sent.
            </p>
            <ul className="grid gap-2">
              {review.checked.map((r) => (
                <Row key={r.line} r={r} />
              ))}
            </ul>
            <div className="sticky bottom-0 -mx-1 bg-surface-alt/95 px-1 py-3 backdrop-blur">
              <Button
                type="submit"
                name="intent"
                value="confirm"
                size="lg"
                disabled={busy || sendable === 0}
              >
                Queue the ticked requests
              </Button>
            </div>
          </section>
        )}
      </Form>
    </div>
  );
}

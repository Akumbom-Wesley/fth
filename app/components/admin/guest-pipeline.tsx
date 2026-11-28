import { Form, Link, useNavigation } from "react-router";
import { Field } from "~/components/forms/field";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Textarea } from "~/components/ui/textarea";
import { STAGE_NAME, STAGES, type Stage } from "~/podcast/pipeline";

export type PipelineData = {
  status: Stage;
  phone: string | null;
  email: string;
  language: "en" | "fr";
  notes: string;
  proposedDate: string | null;
  recordingDate: string | null;
  waiting: boolean;
  history: { at: string; text: string }[];
  messages: { at: string; label: string; status: string }[];
};

/** Stage, contact, dates, notes, the request button, history and messages. */
export function GuestPipeline({ p, errors }: { p: PipelineData; errors: Record<string, string> }) {
  const busy = useNavigation().state !== "idle";
  return (
    <section className="mb-8 grid gap-6 rounded-lg border border-line bg-surface p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold">Pipeline</h2>
        <Badge>{STAGE_NAME[p.status]}</Badge>
      </div>

      <Form method="post" className="grid gap-6" noValidate>
        <div className="grid gap-6 sm:grid-cols-2">
          <Field id="status" label="Stage">
            {(a) => (
              <select
                {...a}
                name="status"
                defaultValue={p.status}
                className="h-11 w-full rounded-md border border-input bg-surface px-3 text-base"
              >
                {STAGES.map((s) => (
                  <option key={s} value={s}>
                    {STAGE_NAME[s]}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field id="language" label="Language for messages">
            {(a) => (
              <select
                {...a}
                name="language"
                defaultValue={p.language}
                className="h-11 w-full rounded-md border border-input bg-surface px-3 text-base"
              >
                <option value="en">English</option>
                <option value="fr">French</option>
              </select>
            )}
          </Field>
          <Field
            id="phone"
            label="WhatsApp number"
            help="Cameroon numbers can be typed as 6XX XX XX XX."
            error={errors.phone}
          >
            {(a) => <Input {...a} name="phone" type="tel" defaultValue={p.phone ?? ""} />}
          </Field>
          <Field id="email" label="Email (optional)" error={errors.email}>
            {(a) => <Input {...a} name="email" type="email" defaultValue={p.email} />}
          </Field>
          <Field
            id="proposedDate"
            label="Proposed recording date"
            help="Goes into the request message as {date}."
          >
            {(a) => (
              <Input {...a} name="proposedDate" type="date" defaultValue={p.proposedDate ?? ""} />
            )}
          </Field>
          <Field id="recordingDate" label="Recording date" help="Once it's agreed.">
            {(a) => (
              <Input {...a} name="recordingDate" type="date" defaultValue={p.recordingDate ?? ""} />
            )}
          </Field>
        </div>
        <Field id="notes" label="Notes for the team">
          {(a) => <Textarea {...a} name="notes" rows={3} defaultValue={p.notes} />}
        </Field>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" name="intent" value="pipeline" disabled={busy}>
            Save pipeline details
          </Button>
        </div>
      </Form>

      <div className="rounded-md bg-surface-alt p-4">
        <p className="text-sm font-semibold">Guest request</p>
        <p className="mt-1 text-sm text-ink-muted">
          {p.waiting
            ? "A message to this guest is already waiting in the send queue."
            : !p.phone
              ? "Add their WhatsApp number first."
              : p.proposedDate
                ? "Sends the request with the proposed date, through the send queue."
                : "No proposed date, so the request asks them to suggest one."}
        </p>
        <Form method="post" className="mt-3 flex flex-wrap gap-2">
          <Button
            type="submit"
            name="intent"
            value="request"
            size="sm"
            disabled={busy || !p.phone || p.waiting}
          >
            Send the request
          </Button>
          {(p.status === "recorded" || p.status === "released") && (
            <Button
              type="submit"
              name="intent"
              value="review"
              size="sm"
              variant="outline"
              disabled={busy || !p.phone || p.waiting}
            >
              Ask for a review
            </Button>
          )}
          {p.waiting && (
            <Button asChild size="sm" variant="outline">
              <Link to="/admin/queue">Open the send queue</Link>
            </Button>
          )}
        </Form>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <h3 className="text-sm font-semibold">History</h3>
          {p.history.length === 0 ? (
            <p className="mt-2 text-sm text-ink-muted">Nothing yet.</p>
          ) : (
            <ol className="mt-2 grid gap-1.5 text-sm">
              {p.history.map((h, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: the list never reorders
                <li key={i} className="flex gap-3">
                  <span className="w-24 shrink-0 text-ink-muted">{h.at}</span>
                  <span>{h.text}</span>
                </li>
              ))}
            </ol>
          )}
        </div>
        <div>
          <h3 className="text-sm font-semibold">Messages</h3>
          {p.messages.length === 0 ? (
            <p className="mt-2 text-sm text-ink-muted">None yet.</p>
          ) : (
            <ul className="mt-2 grid gap-1.5 text-sm">
              {p.messages.map((m, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: the list never reorders
                <li key={i} className="flex gap-3">
                  <span className="w-24 shrink-0 text-ink-muted">{m.at}</span>
                  <span>
                    {m.label} · <span className="text-ink-muted">{m.status}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}

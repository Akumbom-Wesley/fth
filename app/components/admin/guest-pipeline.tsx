import { Form, Link, useNavigation } from "react-router";
import { ActionStrip, FormActions, Panel } from "~/components/admin/panel";
import { Field } from "~/components/forms/field";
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
  waiting: boolean;
  history: { at: string; text: string }[];
  messages: { at: string; label: string; status: string }[];
};

const select = "h-11 w-full rounded-md border border-input bg-surface px-3 text-base";

/** The Pipeline tab: stage and contact, the request, history and messages. */
export function GuestPipeline({ p, errors }: { p: PipelineData; errors: Record<string, string> }) {
  const busy = useNavigation().state !== "idle";
  return (
    <>
      <Panel title="Stage and contact" description="Where this guest is, and how to reach them.">
        <Form method="post" className="grid gap-6" noValidate>
          <div className="grid gap-6 sm:grid-cols-2">
            <Field id="status" label="Stage">
              {(a) => (
                <select {...a} name="status" defaultValue={p.status} className={select}>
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
                <select {...a} name="language" defaultValue={p.language} className={select}>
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
          </div>
          <Field id="notes" label="Notes for the team">
            {(a) => <Textarea {...a} name="notes" rows={3} defaultValue={p.notes} />}
          </Field>
          <FormActions>
            <Button type="submit" name="intent" value="pipeline" disabled={busy}>
              Save
            </Button>
          </FormActions>
        </Form>
      </Panel>

      <Panel title="Messages to the guest" description="Sent through the WhatsApp send queue.">
        <ActionStrip
          title="Guest request"
          text={
            p.waiting
              ? "A message to this guest is already waiting in the send queue."
              : !p.phone
                ? "Add their WhatsApp number first."
                : p.proposedDate
                  ? "Asks them to be a guest, with the proposed date."
                  : "No proposed date, so the request asks them to suggest one."
          }
        >
          <Form method="post" className="flex flex-wrap gap-2">
            <Button
              type="submit"
              name="intent"
              value="request"
              size="sm"
              disabled={busy || !p.phone || p.waiting}
            >
              Send the request
            </Button>
            {p.waiting && (
              <Button asChild size="sm" variant="outline">
                <Link to="/admin/queue">Open the send queue</Link>
              </Button>
            )}
          </Form>
        </ActionStrip>
        {(p.status === "recorded" || p.status === "released") && (
          <ActionStrip
            title="Review"
            text="Asks them to review their time on the show, on their guest page."
          >
            <Form method="post">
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
            </Form>
          </ActionStrip>
        )}
      </Panel>

      <div className="grid gap-6 md:grid-cols-2">
        <Panel title="History">
          <Timeline
            empty="Nothing yet."
            rows={p.history.map((h) => ({ at: h.at, text: h.text }))}
          />
        </Panel>
        <Panel title="Messages sent">
          <Timeline
            empty="None yet."
            rows={p.messages.map((m) => ({ at: m.at, text: m.label, note: m.status }))}
          />
        </Panel>
      </div>
    </>
  );
}

function Timeline({
  rows,
  empty,
}: {
  rows: { at: string; text: string; note?: string }[];
  empty: string;
}) {
  if (rows.length === 0) return <p className="text-sm text-ink-muted">{empty}</p>;
  return (
    <ol className="grid gap-3 text-sm">
      {rows.map((r, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: the list never reorders
        <li key={i} className="grid grid-cols-[6.5rem_1fr] gap-3">
          <span className="text-ink-muted tabular-nums">{r.at}</span>
          <span className="min-w-0">
            {r.text}
            {r.note && <span className="block text-ink-muted">{r.note}</span>}
          </span>
        </li>
      ))}
    </ol>
  );
}

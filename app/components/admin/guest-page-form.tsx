import { CheckCircle2, Clock } from "lucide-react";
import { Form, Link, useNavigation } from "react-router";
import { ActionStrip, FormActions, Panel } from "~/components/admin/panel";
import { Field } from "~/components/forms/field";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Textarea } from "~/components/ui/textarea";

export type GuestPageData = {
  recordingDate: string;
  recordingTime: string;
  venue: string;
  venueMapUrl: string;
  bring: string;
  brief: string;
  questions: string;
  shareQuestions: boolean;
  /** "12 Dec, 09:14" when the guest tapped "I'll be there". */
  confirmedAt: string | null;
  /** The guest's private page, if a link exists and can be opened. */
  pageUrl: string | null;
  canSend: boolean;
  waiting: boolean;
};

function ConfirmBadge({ p }: { p: GuestPageData }) {
  if (!p.recordingDate) return null;
  return p.confirmedAt ? (
    <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-50 px-2.5 py-1 text-sm font-medium text-emerald-700">
      <CheckCircle2 className="size-4" aria-hidden="true" />
      Confirmed {p.confirmedAt}
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 rounded-md bg-amber-50 px-2.5 py-1 text-sm font-medium text-amber-700">
      <Clock className="size-4" aria-hidden="true" />
      Not confirmed yet
    </span>
  );
}

/** The Recording tab: details the guest sees before the recording, and sending them. */
export function GuestPageForm({ p, errors }: { p: GuestPageData; errors: Record<string, string> }) {
  const busy = useNavigation().state !== "idle";
  return (
    <>
      <Panel
        title="Guest page"
        description="Their private page: open it, or send it to them."
        aside={<ConfirmBadge p={p} />}
      >
        <ActionStrip
          title="Send the guest page"
          text={
            p.waiting
              ? "A message to this guest is already waiting in the send queue."
              : !p.canSend
                ? "Add their WhatsApp number (Pipeline tab) and a recording date first."
                : "Sends their private link with the date. They confirm with one tap."
          }
        >
          <Form method="post" className="flex flex-wrap gap-2">
            <Button
              type="submit"
              name="intent"
              value="sendPage"
              size="sm"
              disabled={busy || !p.canSend || p.waiting}
            >
              Send the guest page
            </Button>
            {p.pageUrl ? (
              <Button asChild size="sm" variant="outline">
                <a href={p.pageUrl} target="_blank" rel="noopener noreferrer">
                  See it as the guest
                </a>
              </Button>
            ) : (
              <Button
                type="submit"
                name="intent"
                value="makeLink"
                size="sm"
                variant="outline"
                disabled={busy}
              >
                Create their private link
              </Button>
            )}
            {p.waiting && (
              <Button asChild size="sm" variant="outline">
                <Link to="/admin/queue">Open the send queue</Link>
              </Button>
            )}
          </Form>
        </ActionStrip>
        {p.pageUrl && (
          <p className="text-xs text-ink-muted">
            Opening their page is safe, but don't tap "I'll be there" for them: that confirms for
            the guest.
          </p>
        )}
      </Panel>

      <Panel
        title="Recording details"
        description="Changing the date or time asks the guest to confirm again."
      >
        <Form method="post" className="grid gap-6" noValidate>
          <div className="grid gap-6 sm:grid-cols-2">
            <Field id="recordingDate" label="Recording date" error={errors.recordingDate}>
              {(a) => (
                <Input {...a} name="recordingDate" type="date" defaultValue={p.recordingDate} />
              )}
            </Field>
            <Field id="recordingTime" label="Time (Bamenda)" error={errors.recordingTime}>
              {(a) => (
                <Input {...a} name="recordingTime" type="time" defaultValue={p.recordingTime} />
              )}
            </Field>
            <Field id="venue" label="Venue" help="For example: FTH studio, Up Station">
              {(a) => <Input {...a} name="venue" defaultValue={p.venue} />}
            </Field>
            <Field
              id="venueMapUrl"
              label="Maps link (optional)"
              help="Without one, the page searches Maps for the venue."
              error={errors.venueMapUrl}
            >
              {(a) => <Input {...a} name="venueMapUrl" defaultValue={p.venueMapUrl} />}
            </Field>
          </div>
          <Field id="brief" label="What we'll talk about" help="A short brief for the guest.">
            {(a) => <Textarea {...a} name="brief" rows={4} defaultValue={p.brief} />}
          </Field>
          <div className="grid gap-6 sm:grid-cols-2">
            <Field id="bring" label="What to bring" help="One item per line.">
              {(a) => <Textarea {...a} name="bring" rows={6} defaultValue={p.bring} />}
            </Field>
            <Field id="questions" label="Question guide" help="One question per line.">
              {(a) => <Textarea {...a} name="questions" rows={6} defaultValue={p.questions} />}
            </Field>
          </div>
          <label className="flex cursor-pointer items-center gap-3 text-sm">
            <input
              type="checkbox"
              name="shareQuestions"
              defaultChecked={p.shareQuestions}
              className="size-4 shrink-0 accent-brand"
            />
            Show the question guide to the guest
          </label>
          <FormActions>
            <Button type="submit" name="intent" value="prep" disabled={busy}>
              Save recording details
            </Button>
          </FormActions>
        </Form>
      </Panel>
    </>
  );
}

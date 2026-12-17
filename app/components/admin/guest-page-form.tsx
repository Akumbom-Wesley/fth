import { CheckCircle2, Clock } from "lucide-react";
import { Form, Link, useNavigation } from "react-router";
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

/** The recording details the guest sees on their page, and the send button. */
export function GuestPageForm({ p, errors }: { p: GuestPageData; errors: Record<string, string> }) {
  const busy = useNavigation().state !== "idle";
  return (
    <section className="mb-8 grid gap-6 rounded-lg border border-line bg-surface p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold">Recording and guest page</h2>
          <p className="mt-1 text-sm text-ink-muted">
            What the guest sees on their private page before the recording.
          </p>
        </div>
        {p.recordingDate &&
          (p.confirmedAt ? (
            <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-50 px-2.5 py-1 text-sm font-medium text-emerald-700">
              <CheckCircle2 className="size-4" aria-hidden="true" />
              Confirmed {p.confirmedAt}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-md bg-amber-50 px-2.5 py-1 text-sm font-medium text-amber-700">
              <Clock className="size-4" aria-hidden="true" />
              Not confirmed yet
            </span>
          ))}
      </div>

      <Form method="post" className="grid gap-6" noValidate>
        <div className="grid gap-6 sm:grid-cols-2">
          <Field
            id="recordingDate"
            label="Recording date"
            help="Changing the date or time asks the guest to confirm again."
            error={errors.recordingDate}
          >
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
            {(a) => <Textarea {...a} name="bring" rows={5} defaultValue={p.bring} />}
          </Field>
          <Field id="questions" label="Question guide" help="One question per line.">
            {(a) => <Textarea {...a} name="questions" rows={5} defaultValue={p.questions} />}
          </Field>
        </div>
        <label className="flex cursor-pointer items-center gap-3 text-sm">
          <input
            type="checkbox"
            name="shareQuestions"
            defaultChecked={p.shareQuestions}
            className="size-4 accent-brand"
          />
          Show the question guide to the guest
        </label>
        <div>
          <Button type="submit" name="intent" value="prep" disabled={busy}>
            Save recording details
          </Button>
        </div>
      </Form>

      <div className="rounded-md bg-surface-alt p-4">
        <p className="text-sm font-semibold">Send the guest page</p>
        <p className="mt-1 text-sm text-ink-muted">
          {p.waiting
            ? "A message to this guest is already waiting in the send queue."
            : !p.canSend
              ? "Add their WhatsApp number and a recording date first."
              : "Sends their private link through the send queue, with the date in the message."}
        </p>
        <Form method="post" className="mt-3 flex flex-wrap gap-2">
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
        {p.pageUrl && (
          <p className="mt-3 text-xs text-ink-muted">
            Opening it is safe, but don't tap "I'll be there" for them: that confirms for the guest.
          </p>
        )}
      </div>
    </section>
  );
}

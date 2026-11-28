import { Form, useNavigation } from "react-router";
import { Field } from "~/components/forms/field";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Textarea } from "~/components/ui/textarea";

type Values = Record<string, unknown>;
type Errors = Record<string, string | undefined>;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="grid gap-6 rounded-lg border border-line bg-surface p-6">
      <legend className="px-1 text-sm font-semibold uppercase tracking-[0.1em] text-ink-muted">
        {title}
      </legend>
      {children}
    </fieldset>
  );
}

/** Create and edit form for a gathering. Times are Bamenda time. */
export function GatheringForm({
  values,
  errors,
  submitLabel,
}: {
  values: Values;
  errors: Errors;
  submitLabel: string;
}) {
  const busy = useNavigation().state === "submitting";
  const v = (k: string) => (values[k] === undefined || values[k] === null ? "" : String(values[k]));

  const text = (
    name: string,
    label: string,
    opts: { help?: string; type?: string; required?: boolean } = {},
  ) => (
    <Field id={name} label={label} help={opts.help} error={errors[name]}>
      {(a) => (
        <Input
          {...a}
          name={name}
          type={opts.type ?? "text"}
          defaultValue={v(name)}
          required={opts.required}
        />
      )}
    </Field>
  );

  const area = (name: string, label: string, help?: string) => (
    <Field id={name} label={label} help={help} error={errors[name]}>
      {(a) => <Textarea {...a} name={name} rows={4} defaultValue={v(name)} />}
    </Field>
  );

  return (
    <Form method="post" className="grid max-w-3xl gap-8" noValidate>
      <Section title="Basics">
        <div className="grid gap-6 sm:grid-cols-[8rem_1fr]">
          {text("number", "Number", { type: "number", help: "Common Ground #", required: true })}
          {text("venue", "Venue", { help: "For example: Bamenda Tech Research Center, Bambili" })}
        </div>
        <div className="grid gap-6 sm:grid-cols-2">
          {text("titleEn", "Title (English)", { required: true })}
          {text("titleFr", "Title (French)", { required: true })}
        </div>
      </Section>

      <Section title="Topic">
        <div className="grid gap-6 sm:grid-cols-2">
          {area("topicEn", "Topic (English)", "One or two sentences shown on the public page.")}
          {area("topicFr", "Topic (French)")}
          {area(
            "promptsEn",
            "Prompt questions (English)",
            "One question per line. Shared in the WhatsApp group before the gathering.",
          )}
          {area("promptsFr", "Prompt questions (French)")}
        </div>
      </Section>

      <Section title="When and how many (Bamenda time)">
        <div className="grid gap-6 sm:grid-cols-2">
          {text("startsAt", "Starts", { type: "datetime-local", required: true })}
          {text("durationMinutes", "Length in minutes", {
            type: "number",
            help: "150 = 2.5 hours",
          })}
          {text("capacity", "Places", { type: "number", required: true, help: "Usually 30 to 40" })}
          {text("waitlistLimit", "Waitlist size", { type: "number", help: "Usually 20" })}
          {text("applicationsOpenAt", "Applications open", {
            type: "datetime-local",
            required: true,
          })}
          {text("applicationsCloseAt", "Applications close", {
            type: "datetime-local",
            required: true,
          })}
        </div>
      </Section>

      <Section title="Confirming places">
        <p className="-mt-2 text-sm text-ink-muted">
          Two days before, everyone with a place is asked to confirm. The deadline is the day before
          at 18:00.
        </p>
        <Field
          id="noAnswerPolicy"
          label="If someone doesn't answer by the deadline"
          error={errors.noAnswerPolicy}
        >
          {(a) => (
            <select
              {...a}
              name="noAnswerPolicy"
              defaultValue={v("noAnswerPolicy") || "hold"}
              className="h-11 w-full rounded-md border border-input bg-surface px-3 text-base"
            >
              <option value="hold">Hold their place. The team decides.</option>
              <option value="release">Give their place to the waitlist automatically.</option>
            </select>
          )}
        </Field>
        {text("whatsappGroupUrl", "WhatsApp group link", {
          help: "Sent to people once they confirm. For example https://chat.whatsapp.com/...",
        })}
      </Section>

      <Section title="Status">
        <Field
          id="status"
          label="Who can see it"
          error={errors.status}
          help="Draft: team only. Published: on the public page, and people can apply between the open and close times."
        >
          {(a) => (
            <select
              {...a}
              name="status"
              defaultValue={v("status") || "draft"}
              className="h-11 w-full rounded-md border border-input bg-surface px-3 text-base"
            >
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="cancelled">Cancelled</option>
            </select>
          )}
        </Field>
      </Section>

      <div>
        <Button type="submit" size="lg" disabled={busy}>
          {busy ? "Saving..." : submitLabel}
        </Button>
      </div>
    </Form>
  );
}

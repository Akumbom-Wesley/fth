import { Form, useNavigation } from "react-router";
import { Field } from "~/components/forms/field";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Textarea } from "~/components/ui/textarea";
import { TOPIC_NAME, TOPICS } from "~/podcast/topics";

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

/** Create and edit form for an episode and its guest. */
export function EpisodeForm({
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

  const text = (name: string, label: string, opts: { help?: string; type?: string } = {}) => (
    <Field id={name} label={label} help={opts.help} error={errors[name]}>
      {(a) => <Input {...a} name={name} type={opts.type ?? "text"} defaultValue={v(name)} />}
    </Field>
  );
  const area = (name: string, label: string, help?: string, rows = 5) => (
    <Field id={name} label={label} help={help} error={errors[name]}>
      {(a) => <Textarea {...a} name={name} rows={rows} defaultValue={v(name)} />}
    </Field>
  );

  return (
    <Form method="post" className="grid max-w-3xl gap-8" noValidate>
      <Section title="Episode">
        <div className="grid gap-6 sm:grid-cols-[8rem_1fr]">
          {text("number", "Number", { type: "number", help: "EP number" })}
          {text("title", "Title", { help: "For example: The Making of a Founder" })}
        </div>
        <div className="grid gap-6 sm:grid-cols-2">
          {text("youtube", "YouTube video", { help: "A YouTube link or the video ID" })}
          {text("releasedOn", "Released on", { type: "date" })}
        </div>
        {area("summaryEn", "Summary", "Shown on the episode page. Paragraphs are kept.", 8)}
        {area(
          "summaryFr",
          "Summary in French (optional)",
          "Shown on the French site if filled in.",
        )}
      </Section>

      <Section title="Guest">
        <div className="grid gap-6 sm:grid-cols-2">
          {text("guestName", "Name")}
          {text("guestRole", "Role", { help: "For example: Founder, AFRIQ" })}
        </div>
        {area("guestBioEn", "Short bio (optional)", "Two or three sentences.", 3)}
        {area("guestBioFr", "Short bio in French (optional)", undefined, 3)}
      </Section>

      <Section title="Topic">
        <Field
          id="topic"
          label="Topic"
          error={errors.topic}
          help="Used for the filters on the Episodes page."
        >
          {(a) => (
            <select
              {...a}
              name="topic"
              defaultValue={v("topic")}
              className="h-11 w-full rounded-md border border-input bg-surface px-3 text-base"
            >
              <option value="">No topic yet</option>
              {TOPICS.map((t) => (
                <option key={t} value={t}>
                  {TOPIC_NAME[t]}
                </option>
              ))}
            </select>
          )}
        </Field>
      </Section>

      <Section title="Status">
        <Field
          id="status"
          label="Who can see it"
          error={errors.status}
          help="Draft: team only. Published: on the website. Publishing needs the YouTube video."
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

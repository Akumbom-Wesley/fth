import { data, Form, Link, redirect, useNavigation } from "react-router";
import { teamMemberContext } from "~/auth/session.server";
import { Field } from "~/components/forms/field";
import { Alert, AlertDescription } from "~/components/ui/alert";
import { Button } from "~/components/ui/button";
import { Textarea } from "~/components/ui/textarea";
import { getDb } from "~/db";
import { logAudit, requestIp } from "~/lib/audit.server";
import { getTemplate, updateTemplate } from "~/messages/queue.server";
import { PLACEHOLDERS, unknownPlaceholders } from "~/messages/render";
import type { Route } from "./+types/edit";

export const meta = () => [{ title: "Edit message | Team" }];

const MAX = 1000;

export async function loader({ params }: Route.LoaderArgs) {
  const t = await getTemplate(getDb(), params.key);
  if (!t) throw data(null, { status: 404 });
  return { template: { key: t.key, label: t.label, bodyEn: t.bodyEn, bodyFr: t.bodyFr } };
}

export async function action({ request, params, context }: Route.ActionArgs) {
  const member = context.get(teamMemberContext);
  if (!member) throw redirect("/auth/sign-in");
  const db = getDb();
  const t = await getTemplate(db, params.key);
  if (!t) throw data(null, { status: 404 });

  const form = await request.formData();
  const bodyEn = String(form.get("bodyEn") ?? "").trim();
  const bodyFr = String(form.get("bodyFr") ?? "").trim();
  const errors: { bodyEn?: string; bodyFr?: string } = {};
  for (const [field, value] of [
    ["bodyEn", bodyEn],
    ["bodyFr", bodyFr],
  ] as const) {
    if (!value) errors[field] = "Please write the message.";
    else if (value.length > MAX) errors[field] = `Too long (max ${MAX} characters).`;
    else if (unknownPlaceholders(value).length > 0) {
      errors[field] = `Unknown placeholder: ${unknownPlaceholders(value)
        .map((p) => `{${p}}`)
        .join(", ")}`;
    }
  }
  if (errors.bodyEn || errors.bodyFr) return { errors, values: { bodyEn, bodyFr } };

  await updateTemplate(db, t.key, { bodyEn, bodyFr }, member.id);
  await logAudit(db, {
    actorType: "team",
    actorId: member.id,
    action: "template.updated",
    targetType: "message_template",
    targetId: t.key,
    details: { version: t.version + 1 },
    ip: requestIp(request),
  });
  throw redirect("/admin/messages");
}

export default function EditMessage({ loaderData, actionData }: Route.ComponentProps) {
  const { template: t } = loaderData;
  const values = actionData?.values ?? t;
  const errors = actionData?.errors ?? {};
  const busy = useNavigation().state === "submitting";

  return (
    <div className="max-w-2xl">
      <Link to="/admin/messages" className="text-sm font-semibold text-brand hover:underline">
        All messages
      </Link>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight">{t.label}</h1>

      {(errors.bodyEn || errors.bodyFr) && (
        <Alert variant="destructive" className="mt-6">
          <AlertDescription>Please check the messages below.</AlertDescription>
        </Alert>
      )}

      <Form method="post" className="mt-8 grid gap-6">
        <Field id="bodyEn" label="English" error={errors.bodyEn}>
          {(p) => (
            <Textarea {...p} name="bodyEn" rows={5} maxLength={MAX} defaultValue={values.bodyEn} />
          )}
        </Field>
        <Field id="bodyFr" label="French" error={errors.bodyFr}>
          {(p) => (
            <Textarea {...p} name="bodyFr" rows={5} maxLength={MAX} defaultValue={values.bodyFr} />
          )}
        </Field>

        <section className="rounded-lg bg-surface p-4 text-sm">
          <h2 className="font-semibold">Placeholders</h2>
          <p className="mt-1 text-ink-muted">Type these exactly, with the curly brackets.</p>
          <dl className="mt-3 grid grid-cols-[6rem_1fr] gap-x-3 gap-y-1">
            {Object.entries(PLACEHOLDERS).map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="font-mono">{`{${k}}`}</dt>
                <dd className="text-ink-muted">{v}</dd>
              </div>
            ))}
          </dl>
        </section>

        <p className="text-sm text-ink-muted">
          Saving creates a new version. Messages already in the queue keep the text they were queued
          with.
        </p>
        <div>
          <Button type="submit" disabled={busy}>
            Save
          </Button>
        </div>
      </Form>
    </div>
  );
}

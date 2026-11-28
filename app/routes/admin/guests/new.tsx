import { Form, Link, redirect, useNavigation } from "react-router";
import { teamMemberContext } from "~/auth/session.server";
import { normalizePhone } from "~/common-ground/phone.server";
import { Field } from "~/components/forms/field";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Textarea } from "~/components/ui/textarea";
import { getDb } from "~/db";
import { logAudit, requestIp } from "~/lib/audit.server";
import { createProspect, guestByPhone } from "~/podcast/pipeline.server";
import type { Route } from "./+types/new";

export const meta = () => [{ title: "Add a prospect | Team" }];

export async function action({ request, context }: Route.ActionArgs) {
  const member = context.get(teamMemberContext);
  if (!member) throw redirect("/auth/sign-in");
  const form = await request.formData();
  const text = (k: string, max: number) =>
    String(form.get(k) ?? "")
      .trim()
      .slice(0, max);
  const values = {
    name: text("name", 120),
    phone: text("phone", 30),
    role: text("role", 150),
    language: text("language", 2) === "fr" ? ("fr" as const) : ("en" as const),
    email: text("email", 200),
    notes: text("notes", 2000),
  };
  const errors: Record<string, string> = {};
  if (!values.name) errors.name = "Name is required.";
  const phone = values.phone ? normalizePhone("CM", values.phone) : null;
  if (phone && !phone.ok) {
    errors.phone =
      "That doesn't look like a WhatsApp number. Use +country code for other countries.";
  }
  if (values.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
    errors.email = "That email address doesn't look right.";
  }
  const db = getDb();
  if (phone?.ok) {
    const existing = await guestByPhone(db, phone.e164);
    if (existing)
      errors.phone = `This number belongs to ${existing.name}, already in the pipeline.`;
  }
  if (Object.keys(errors).length > 0) return { errors, values };

  const id = await createProspect(
    db,
    { ...values, phone: phone?.ok ? phone.e164 : null },
    member.id,
  );
  await logAudit(db, {
    actorType: "team",
    actorId: member.id,
    action: "guest.created",
    targetType: "guest",
    targetId: id,
    ip: requestIp(request),
  });
  throw redirect(`/admin/guests/${id}`);
}

export default function NewProspect({ actionData }: Route.ComponentProps) {
  const errors = actionData?.errors ?? {};
  const v = actionData?.values;
  const busy = useNavigation().state !== "idle";
  return (
    <div className="max-w-2xl">
      <Link to="/admin/guests" className="text-sm font-semibold text-brand hover:underline">
        All guests
      </Link>
      <h1 className="mt-3 mb-8 text-3xl font-semibold tracking-tight">Add a prospect</h1>
      <Form
        method="post"
        className="grid gap-6 rounded-lg border border-line bg-surface p-6"
        noValidate
      >
        <Field id="name" label="Name" error={errors.name}>
          {(a) => <Input {...a} name="name" defaultValue={v?.name} autoComplete="off" />}
        </Field>
        <div className="grid gap-6 sm:grid-cols-2">
          <Field
            id="phone"
            label="WhatsApp number"
            help="Cameroon numbers can be typed as 6XX XX XX XX."
            error={errors.phone}
          >
            {(a) => <Input {...a} name="phone" type="tel" defaultValue={v?.phone} />}
          </Field>
          <Field id="language" label="Language for messages">
            {(a) => (
              <select
                {...a}
                name="language"
                defaultValue={v?.language ?? "en"}
                className="h-11 w-full rounded-md border border-input bg-surface px-3 text-base"
              >
                <option value="en">English</option>
                <option value="fr">French</option>
              </select>
            )}
          </Field>
        </div>
        <Field id="role" label="Role or organisation" help="For example: Founder, AFRIQ">
          {(a) => <Input {...a} name="role" defaultValue={v?.role} />}
        </Field>
        <Field id="email" label="Email (optional)" error={errors.email}>
          {(a) => <Input {...a} name="email" type="email" defaultValue={v?.email} />}
        </Field>
        <Field
          id="notes"
          label="Notes for the team (optional)"
          help="Why them, who knows them, topics."
        >
          {(a) => <Textarea {...a} name="notes" rows={4} defaultValue={v?.notes} />}
        </Field>
        <div>
          <Button type="submit" disabled={busy}>
            Add to the pipeline
          </Button>
        </div>
      </Form>
    </div>
  );
}

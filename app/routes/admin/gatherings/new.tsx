import { redirect } from "react-router";
import { teamMemberContext } from "~/auth/session.server";
import { parseGatheringForm } from "~/common-ground/gathering-form.server";
import { createGathering, numberTaken } from "~/common-ground/gatherings.server";
import { GatheringForm } from "~/components/admin/gathering-form";
import { Page, PageHeader } from "~/components/admin/panel";
import { getDb, schema } from "~/db";
import { logAudit, requestIp } from "~/lib/audit.server";
import type { Route } from "./+types/new";

export async function loader() {
  const db = getDb();
  const all = await db.select({ number: schema.gatherings.number }).from(schema.gatherings);
  const next = all.reduce((max, g) => Math.max(max, g.number), 0) + 1;
  return { defaults: { number: next, durationMinutes: 150, capacity: 35, waitlistLimit: 20 } };
}

export async function action({ request, context }: Route.ActionArgs) {
  const member = context.get(teamMemberContext);
  if (!member) throw redirect("/auth/sign-in");
  const parsed = parseGatheringForm(await request.formData());
  if (!parsed.ok) return { errors: parsed.errors, values: parsed.values };

  const db = getDb();
  if (await numberTaken(db, parsed.data.number)) {
    return {
      errors: { number: `Common Ground #${parsed.data.number} already exists.` },
      values: Object.fromEntries(Object.entries(parsed.data).map(([k, v]) => [k, String(v)])),
    };
  }
  const id = await createGathering(db, parsed.data, member.id);
  await logAudit(db, {
    actorType: "team",
    actorId: member.id,
    action: "gathering.created",
    targetType: "gathering",
    targetId: id,
    details: { number: parsed.data.number, status: parsed.data.status },
    ip: requestIp(request),
  });
  throw redirect(`/admin/gatherings/${id}`);
}

export default function NewGathering({ loaderData, actionData }: Route.ComponentProps) {
  return (
    <Page width="form">
      <PageHeader
        title="New gathering"
        description="Saved as a draft until you choose Published."
      />
      <GatheringForm
        values={actionData?.values ?? loaderData.defaults}
        errors={actionData?.errors ?? {}}
        submitLabel="Create gathering"
      />
    </Page>
  );
}

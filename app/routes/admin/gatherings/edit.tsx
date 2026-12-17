import { data, redirect } from "react-router";
import { teamMemberContext } from "~/auth/session.server";
import { parseGatheringForm } from "~/common-ground/gathering-form.server";
import { getGathering, numberTaken, updateGathering } from "~/common-ground/gatherings.server";
import { toBamendaInput } from "~/common-ground/time";
import { GatheringForm } from "~/components/admin/gathering-form";
import { Page, PageHeader } from "~/components/admin/panel";
import { getDb } from "~/db";
import { logAudit, requestIp } from "~/lib/audit.server";
import type { Route } from "./+types/edit";

export async function loader({ params }: Route.LoaderArgs) {
  const g = await getGathering(getDb(), params.id);
  if (!g) throw data(null, { status: 404 });
  return {
    id: g.id,
    number: g.number,
    values: {
      ...g,
      startsAt: toBamendaInput(g.startsAt),
      applicationsOpenAt: toBamendaInput(g.applicationsOpenAt),
      applicationsCloseAt: toBamendaInput(g.applicationsCloseAt),
    },
  };
}

export async function action({ request, params, context }: Route.ActionArgs) {
  const member = context.get(teamMemberContext);
  if (!member) throw redirect("/auth/sign-in");
  const db = getDb();
  const existing = await getGathering(db, params.id);
  if (!existing) throw data(null, { status: 404 });

  const parsed = parseGatheringForm(await request.formData());
  if (!parsed.ok) return { errors: parsed.errors, values: parsed.values };
  if (await numberTaken(db, parsed.data.number, existing.id)) {
    return {
      errors: { number: `Common Ground #${parsed.data.number} already exists.` },
      values: Object.fromEntries(Object.entries(parsed.data).map(([k, v]) => [k, String(v)])),
    };
  }
  await updateGathering(db, existing.id, parsed.data);
  await logAudit(db, {
    actorType: "team",
    actorId: member.id,
    action: "gathering.updated",
    targetType: "gathering",
    targetId: existing.id,
    details: { number: parsed.data.number, status: parsed.data.status },
    ip: requestIp(request),
  });
  throw redirect(`/admin/gatherings/${existing.id}`);
}

export default function EditGathering({ loaderData, actionData }: Route.ComponentProps) {
  return (
    <Page width="form">
      <PageHeader eyebrow={`Common Ground #${loaderData.number}`} title="Edit gathering" />
      <GatheringForm
        values={actionData?.values ?? loaderData.values}
        errors={actionData?.errors ?? {}}
        submitLabel="Save changes"
      />
    </Page>
  );
}

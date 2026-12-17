import { Form, redirect, useNavigation } from "react-router";
import { teamMemberContext } from "~/auth/session.server";
import { FormActions, Notice, Page, PageHeader, Panel } from "~/components/admin/panel";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { getDb } from "~/db";
import { logAudit, requestIp } from "~/lib/audit.server";
import { checklistItems, saveChecklist } from "~/podcast/production.server";
import type { Route } from "./+types/equipment";

export const meta = () => [{ title: "Equipment list | Team" }];

const BLANK_ROWS = 3;

export async function loader() {
  const items = await checklistItems(getDb());
  return { items: items.map((i) => ({ id: i.id, label: i.label })) };
}

export async function action({ request, context }: Route.ActionArgs) {
  const member = context.get(teamMemberContext);
  if (!member) throw redirect("/auth/sign-in");
  const form = await request.formData();
  const ids = form.getAll("id").map(String);
  const labels = form.getAll("label").map(String);
  const rows = labels
    .map((label, i) => ({ id: ids[i] ?? "", label: label.trim().slice(0, 120) }))
    .filter((r) => r.label);
  const db = getDb();
  await saveChecklist(db, rows);
  await logAudit(db, {
    actorType: "team",
    actorId: member.id,
    action: "production.checklist_saved",
    targetType: "checklist",
    targetId: "equipment",
    details: { items: rows.length },
    ip: requestIp(request),
  });
  return { notice: "Saved. This week's checklist shows the new list." };
}

export default function Equipment({ loaderData, actionData }: Route.ComponentProps) {
  const busy = useNavigation().state !== "idle";
  const rows = [
    ...loaderData.items,
    ...Array.from({ length: BLANK_ROWS }, () => ({ id: "", label: "" })),
  ];
  return (
    <Page width="form">
      <PageHeader
        eyebrow="Production"
        title="Equipment list"
        description="What gets checked every Saturday before the recording."
      />
      <Notice result={actionData} />
      <Form method="post">
        <Panel
          title="Items"
          description="In the order they're checked. Clear a row to remove it; past weeks keep what was ticked."
        >
          <ol className="grid gap-3">
            {rows.map((r, i) => (
              <li
                // biome-ignore lint/suspicious/noArrayIndexKey: rows are positional form fields
                key={i}
                className="grid grid-cols-[2rem_1fr] items-center gap-3"
              >
                <span className="text-right text-sm text-ink-muted tabular-nums">{i + 1}.</span>
                <input type="hidden" name="id" value={r.id} />
                <Input
                  name="label"
                  defaultValue={r.label}
                  maxLength={120}
                  aria-label={`Item ${i + 1}`}
                />
              </li>
            ))}
          </ol>
          <FormActions>
            <Button type="submit" disabled={busy}>
              Save the list
            </Button>
          </FormActions>
        </Panel>
      </Form>
    </Page>
  );
}

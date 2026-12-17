import { desc, eq } from "drizzle-orm";
import { Empty, Page, PageHeader, Panel } from "~/components/admin/panel";
import { Badge } from "~/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import { getDb, schema } from "~/db";
import { actorLabel, LABELS } from "~/lib/audit-labels";
import type { Route } from "./+types/audit";

export async function loader() {
  const db = getDb();
  const rows = await db
    .select({
      id: schema.auditLog.id,
      at: schema.auditLog.at,
      action: schema.auditLog.action,
      actorType: schema.auditLog.actorType,
      details: schema.auditLog.details,
      memberName: schema.teamMembers.name,
    })
    .from(schema.auditLog)
    .leftJoin(schema.teamMembers, eq(schema.auditLog.actorId, schema.teamMembers.id))
    .orderBy(desc(schema.auditLog.id))
    .limit(100);
  return { rows };
}

function describe(details: string | null): string {
  if (!details) return "";
  try {
    const d = JSON.parse(details) as Record<string, unknown>;
    return Object.entries(d)
      .map(([k, v]) => `${k}: ${String(v)}`)
      .join(", ");
  } catch {
    return "";
  }
}

/** Lines the first and last table columns up with the panel header. */
const EDGE_CELLS =
  "[&_tr>*:first-child]:pl-5 [&_tr>*:last-child]:pr-5 sm:[&_tr>*:first-child]:pl-6 sm:[&_tr>*:last-child]:pr-6";

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Africa/Douala",
});

export default function AuditLog({ loaderData }: Route.ComponentProps) {
  const { rows } = loaderData;
  return (
    <Page width="wide">
      <PageHeader
        title="Audit log"
        description="The latest 100 events, newest first. Times are Bamenda time."
      />

      {rows.length === 0 ? (
        <Empty>Nothing recorded yet.</Empty>
      ) : (
        <Panel title="Events" flush>
          <Table className={EDGE_CELLS}>
            <TableHeader>
              <TableRow>
                <TableHead>When</TableHead>
                <TableHead>What</TableHead>
                <TableHead>Who</TableHead>
                <TableHead>Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="whitespace-nowrap">
                    {dateFormat.format(new Date(r.at))}
                  </TableCell>
                  <TableCell>
                    <Badge variant={r.action.endsWith("refused") ? "destructive" : "secondary"}>
                      {LABELS[r.action] ?? r.action}
                    </Badge>
                  </TableCell>
                  <TableCell>{actorLabel(r.actorType, r.memberName)}</TableCell>
                  <TableCell className="min-w-64 whitespace-normal wrap-break-word text-ink-muted">
                    {describe(r.details)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Panel>
      )}
    </Page>
  );
}

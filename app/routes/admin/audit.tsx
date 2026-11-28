import { desc, eq } from "drizzle-orm";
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
import type { Route } from "./+types/audit";

const LABELS: Record<string, string> = {
  "auth.sign_in": "Signed in",
  "auth.sign_out": "Signed out",
  "auth.sign_in_refused": "Sign-in refused",
  "auth.sign_in_failed": "Sign-in failed",
  "team.member_added": "Team member added",
  "team.member_removed": "Team member removed",
  "gathering.created": "Gathering created",
  "gathering.updated": "Gathering updated",
  "applications.viewed": "Viewed applications",
  "access_link.reissued": "New private link",
  "application.created": "Application",
  "application.submitted": "Application received",
  "messages.queued": "Messages queued",
  "template.updated": "Message edited",
  "episode.created": "Episode created",
  "episode.updated": "Episode updated",
  "video.dismissed": "Video set aside",
  "guest.updated": "Guest profile updated",
  "guest.created": "Prospect added",
  "guest.stage_changed": "Guest moved",
  "guest.pipeline_updated": "Guest details updated",
  "guest.request_queued": "Guest request queued",
  "guest.bulk_requests": "Bulk guest requests queued",
  "guest.photo_updated": "Guest photo updated",
  "guest.photo_removed": "Guest photo removed",
  "application.viewed": "Viewed an application",
  "application.cancelled": "Cancelled an application",
  "application.confirmed": "Marked confirmed",
  "application.offered": "Offered a place",
  "gathering.confirmations_started": "Asked everyone to confirm",
  "gathering.hourly_check": "Hourly check",
};

/** Who did it, in words. */
function actorLabel(actorType: string, memberName: string | null): string {
  if (memberName) return memberName;
  if (actorType === "system") return "Team command";
  if (actorType === "anonymous") return "Member of the public";
  return "Not signed in";
}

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

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Africa/Douala",
});

export default function AuditLog({ loaderData }: Route.ComponentProps) {
  const { rows } = loaderData;
  return (
    <div>
      <h1 className="text-3xl font-semibold tracking-tight">Audit log</h1>
      <p className="mt-2 max-w-prose text-ink-muted">
        The latest 100 events, newest first. Times are Bamenda time.
      </p>

      {rows.length === 0 ? (
        <p className="mt-8 rounded-lg border border-dashed border-line bg-surface p-8 text-center text-ink-muted">
          Nothing recorded yet.
        </p>
      ) : (
        <div className="mt-8 overflow-x-auto rounded-lg border border-line bg-surface">
          <Table>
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
                  <TableCell className="text-ink-muted">{describe(r.details)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}

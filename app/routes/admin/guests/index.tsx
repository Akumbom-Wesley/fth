import { data, Form, Link, redirect, useNavigation } from "react-router";
import { teamMemberContext } from "~/auth/session.server";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { getDb } from "~/db";
import { logAudit, requestIp } from "~/lib/audit.server";
import { COLUMNS, isStage, STAGE_NAME, STAGES } from "~/podcast/pipeline";
import { boardGuests, setStage } from "~/podcast/pipeline.server";
import type { Route } from "./+types/index";

export const meta = () => [{ title: "Guests | Team" }];

const day = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(
    new Date(`${iso}T00:00:00Z`),
  );

export async function loader() {
  return { guests: await boardGuests(getDb()) };
}

export async function action({ request, context }: Route.ActionArgs) {
  const member = context.get(teamMemberContext);
  if (!member) throw redirect("/auth/sign-in");
  const form = await request.formData();
  const id = String(form.get("id") ?? "");
  const stage = String(form.get("stage") ?? "");
  if (!isStage(stage)) throw data(null, { status: 400 });
  const db = getDb();
  if (await setStage(db, id, stage, member.id)) {
    await logAudit(db, {
      actorType: "team",
      actorId: member.id,
      action: "guest.stage_changed",
      targetType: "guest",
      targetId: id,
      details: { stage },
      ip: requestIp(request),
    });
  }
  return { ok: true };
}

export default function GuestBoard({ loaderData }: Route.ComponentProps) {
  const { guests } = loaderData;
  const busy = useNavigation().state !== "idle";

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Guests</h1>
          <p className="mt-2 max-w-prose text-ink-muted">
            Everyone from first idea to released episode. Open a guest for their contact details,
            requests, profile, photo and links.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link to="/admin/guests/bulk">Bulk requests</Link>
          </Button>
          <Button asChild>
            <Link to="/admin/guests/new">Add a prospect</Link>
          </Button>
        </div>
      </div>

      <div className="-mx-5 mt-8 overflow-x-auto px-5 pb-4 sm:-mx-8 sm:px-8">
        <div className="flex snap-x gap-4">
          {COLUMNS.map((col) => {
            const inCol = guests.filter((g) => col.stages.includes(g.status));
            return (
              <section
                key={col.title}
                aria-label={col.title}
                className="w-72 shrink-0 snap-start rounded-lg bg-surface p-3 ring-1 ring-line"
              >
                <h2 className="flex items-center justify-between px-1 pb-3 text-sm font-semibold">
                  {col.title}
                  <span className="rounded-full bg-surface-alt px-2 text-xs text-ink-muted">
                    {inCol.length}
                  </span>
                </h2>
                {inCol.length === 0 ? (
                  <p className="rounded-md border border-dashed border-line p-4 text-center text-xs text-ink-muted">
                    Nobody here
                  </p>
                ) : (
                  <ul className="grid gap-2">
                    {inCol.map((g) => (
                      <li key={g.id} className="rounded-md border border-line bg-surface p-3">
                        <Link
                          to={`/admin/guests/${g.id}`}
                          className="flex items-center gap-3 hover:text-brand"
                        >
                          {g.photo ? (
                            <img src={g.photo} alt="" className="size-10 rounded-sm object-cover" />
                          ) : (
                            <span className="flex size-10 items-center justify-center rounded-sm bg-surface-alt font-semibold text-ink-muted">
                              {g.name.slice(0, 1)}
                            </span>
                          )}
                          <span className="min-w-0">
                            <span className="block truncate font-semibold">{g.name}</span>
                            <span className="block truncate text-xs text-ink-muted">
                              {[g.role, g.organisation].filter(Boolean).join(", ") || "No role yet"}
                            </span>
                          </span>
                        </Link>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {col.stages.length > 1 && (
                            <Badge variant="outline">{STAGE_NAME[g.status]}</Badge>
                          )}
                          {!g.phone && <Badge variant="outline">No number</Badge>}
                          {g.waiting > 0 && <Badge variant="secondary">In send queue</Badge>}
                          {g.status === "scheduled" && g.recordingDate && (
                            <Badge>Records {day(g.recordingDate)}</Badge>
                          )}
                          {g.status === "request_sent" && g.proposedDate && (
                            <Badge variant="secondary">Proposed {day(g.proposedDate)}</Badge>
                          )}
                        </div>
                        <Form method="post" className="mt-3 flex gap-2">
                          <input type="hidden" name="id" value={g.id} />
                          <select
                            name="stage"
                            defaultValue={g.status}
                            aria-label={`Move ${g.name} to`}
                            className="h-9 min-w-0 flex-1 rounded-md border border-input bg-surface px-2 text-sm"
                          >
                            {STAGES.map((s) => (
                              <option key={s} value={s}>
                                {STAGE_NAME[s]}
                              </option>
                            ))}
                          </select>
                          <Button type="submit" size="sm" variant="outline" disabled={busy}>
                            Move
                          </Button>
                        </Form>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}

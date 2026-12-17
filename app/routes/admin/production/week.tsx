import { Check, ChevronLeft, ChevronRight, CircleDashed } from "lucide-react";
import { Form, Link, redirect, useNavigation } from "react-router";
import { teamMemberContext } from "~/auth/session.server";
import { FormActions, Notice, Page, PageHeader, Panel } from "~/components/admin/panel";
import { Field } from "~/components/forms/field";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Textarea } from "~/components/ui/textarea";
import { getDb } from "~/db";
import { logAudit, requestIp } from "~/lib/audit.server";
import { cn } from "~/lib/utils";
import { STAGE_NAME } from "~/podcast/pipeline";
import { bamendaToday } from "~/podcast/portal";
import {
  addDays,
  CHECKLIST_OFFSET,
  type DueState,
  dueState,
  isMilestone,
  isWeekStart,
  MILESTONE,
  MILESTONES,
  shortDay,
  weekStartFor,
  weekState,
} from "~/podcast/production";
import {
  setChecklistItem,
  setMilestone,
  setWeekDetails,
  weekView,
} from "~/podcast/production.server";
import type { Route } from "./+types/week";

export const meta = () => [{ title: "This week | Team" }];

const when = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Douala",
  }).format(new Date(iso));

function chosenWeek(request: Request) {
  const asked = new URL(request.url).searchParams.get("week") ?? "";
  const today = bamendaToday();
  return { start: isWeekStart(asked) ? asked : weekStartFor(today), today };
}

export async function loader({ request }: Route.LoaderArgs) {
  const { start, today } = chosenWeek(request);
  const v = await weekView(getDb(), start);
  const done = Object.fromEntries(MILESTONES.map((m) => [m, Boolean(v.ticks[m])]));
  const checklistDone = v.checklist.length > 0 && v.checklist.every((i) => i.tick);
  return {
    start,
    current: weekStartFor(today),
    weekId: v.week.id,
    notes: v.week.notes,
    guest: v.guest,
    choices: v.choices,
    state: weekState(start, done, checklistDone, today),
    steps: [
      {
        key: "checklist",
        label: "Equipment checklist",
        day: addDays(start, CHECKLIST_OFFSET),
        state: dueState(addDays(start, CHECKLIST_OFFSET), checklistDone, today),
        note: `${v.checklist.filter((i) => i.tick).length} of ${v.checklist.length} ticked`,
        auto: null as string | null,
      },
      ...MILESTONES.map((m) => {
        const tick = v.ticks[m];
        const day = addDays(start, MILESTONE[m].offset);
        return {
          key: m,
          label: MILESTONE[m].label,
          day,
          state: dueState(day, Boolean(tick), today),
          note: tick ? `${tick.by ?? "Ticked automatically"}, ${when(tick.at)}` : "",
          auto:
            m === "record"
              ? "Ticks itself when the guest moves to Recorded."
              : m === "release"
                ? "Ticks itself when the episode is published."
                : null,
        };
      }),
    ],
    checklist: v.checklist.map((i) => ({
      id: i.id,
      label: i.label,
      note: i.tick ? `${i.tick.by ?? "Team"}, ${when(i.tick.at)}` : "",
    })),
  };
}

export async function action({ request, context }: Route.ActionArgs) {
  const member = context.get(teamMemberContext);
  if (!member) throw redirect("/auth/sign-in");
  const db = getDb();
  const form = await request.formData();
  const weekId = String(form.get("weekId") ?? "");
  const intent = String(form.get("intent") ?? "");
  const done = form.get("done") === "1";
  const audit = (action: string, details: Record<string, string>) =>
    logAudit(db, {
      actorType: "team",
      actorId: member.id,
      action,
      targetType: "production_week",
      targetId: weekId,
      details,
      ip: requestIp(request),
    });

  if (intent === "milestone") {
    const m = String(form.get("milestone") ?? "");
    if (!isMilestone(m)) return null;
    await setMilestone(db, weekId, m, done, member.id);
    await audit(done ? "production.ticked" : "production.unticked", { step: m });
    return null;
  }
  if (intent === "item") {
    const itemId = String(form.get("itemId") ?? "");
    await setChecklistItem(db, weekId, itemId, done, member.id);
    await audit(done ? "production.item_ticked" : "production.item_unticked", { item: itemId });
    return null;
  }
  if (intent === "details") {
    const guestId = String(form.get("guestId") ?? "") || null;
    await setWeekDetails(db, weekId, {
      guestId,
      notes: String(form.get("notes") ?? "")
        .trim()
        .slice(0, 2000),
    });
    await audit("production.details_saved", {});
    return { notice: "Saved." };
  }
  return null;
}

const STATE: Record<DueState, { text: string; className: string }> = {
  done: { text: "Done", className: "bg-emerald-50 text-emerald-700" },
  today: { text: "Due today", className: "bg-sky-50 text-sky-700" },
  overdue: { text: "Late", className: "bg-rose-50 text-rose-700" },
  upcoming: { text: "Coming", className: "bg-surface-alt text-ink-muted" },
};

const select = "h-11 w-full rounded-md border border-input bg-surface px-3 text-base";

export default function Week({ loaderData: d, actionData }: Route.ComponentProps) {
  const busy = useNavigation().state !== "idle";
  const end = addDays(d.start, 6);
  const isCurrent = d.start === d.current;
  const weekHref = (day: string) =>
    day === d.current ? "/admin/production" : `/admin/production?week=${day}`;

  return (
    <Page width="wide">
      <PageHeader
        eyebrow={isCurrent ? "This week" : "Production week"}
        title={`${shortDay(d.start)} to ${shortDay(end)}`}
        description={
          d.state.complete
            ? "All done. Well done."
            : `${d.state.doneCount} of ${d.state.total} steps done${d.state.behind ? ", behind schedule" : ", on track"}.`
        }
        actions={
          <>
            <Button asChild variant="outline" size="sm">
              <Link to={weekHref(addDays(d.start, -7))} aria-label="Previous week">
                <ChevronLeft className="size-4" aria-hidden="true" />
                Previous
              </Link>
            </Button>
            {!isCurrent && (
              <Button asChild variant="outline" size="sm">
                <Link to="/admin/production">This week</Link>
              </Button>
            )}
            <Button asChild variant="outline" size="sm">
              <Link to={weekHref(addDays(d.start, 7))} aria-label="Next week">
                Next
                <ChevronRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          </>
        }
      />
      <Notice result={actionData} />

      <Panel
        title="Steps"
        aside={
          <Badge
            className={cn(
              d.state.behind
                ? "bg-rose-600 hover:bg-rose-600"
                : "bg-emerald-600 hover:bg-emerald-600",
              "text-white",
            )}
          >
            {d.state.behind ? "Behind" : d.state.complete ? "Complete" : "On track"}
          </Badge>
        }
        flush
      >
        <ol className="divide-y divide-line">
          {d.steps.map((s) => (
            <li
              key={s.key}
              className="grid gap-3 px-5 py-4 sm:grid-cols-[7.5rem_1fr_auto] sm:items-center sm:px-6"
            >
              <div className="text-sm text-ink-muted tabular-nums">{shortDay(s.day)}</div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  {s.state === "done" ? (
                    <Check className="size-4 shrink-0 text-emerald-600" aria-hidden="true" />
                  ) : (
                    <CircleDashed className="size-4 shrink-0 text-ink-muted" aria-hidden="true" />
                  )}
                  <span className="font-semibold">{s.label}</span>
                  <span
                    className={cn(
                      "rounded px-1.5 py-0.5 text-xs font-medium",
                      STATE[s.state].className,
                    )}
                  >
                    {STATE[s.state].text}
                  </span>
                </div>
                {(s.note || s.auto) && (
                  <p className="mt-1 text-sm text-ink-muted">{s.note || s.auto}</p>
                )}
              </div>
              {s.key === "checklist" ? (
                <Button asChild variant="ghost" size="sm" className="justify-self-start">
                  <a href="#checklist">See the list</a>
                </Button>
              ) : (
                <Form method="post" className="justify-self-start">
                  <input type="hidden" name="weekId" value={d.weekId} />
                  <input type="hidden" name="milestone" value={s.key} />
                  <input type="hidden" name="done" value={s.state === "done" ? "0" : "1"} />
                  <Button
                    type="submit"
                    name="intent"
                    value="milestone"
                    size="sm"
                    variant={s.state === "done" ? "ghost" : "outline"}
                    disabled={busy}
                  >
                    {s.state === "done" ? "Undo" : "Mark done"}
                  </Button>
                </Form>
              )}
            </li>
          ))}
        </ol>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel
          title="Saturday equipment checklist"
          aside={
            <Link
              to="/admin/production/equipment"
              className="text-sm font-semibold text-brand hover:underline"
            >
              Edit the list
            </Link>
          }
          flush
        >
          <ul id="checklist" className="divide-y divide-line">
            {d.checklist.map((i) => (
              <li key={i.id}>
                <Form method="post">
                  <input type="hidden" name="weekId" value={d.weekId} />
                  <input type="hidden" name="itemId" value={i.id} />
                  <input type="hidden" name="done" value={i.note ? "0" : "1"} />
                  <button
                    type="submit"
                    name="intent"
                    value="item"
                    disabled={busy}
                    aria-pressed={Boolean(i.note)}
                    className="flex w-full items-center gap-3 px-5 py-3 text-left transition-colors hover:bg-surface-alt sm:px-6"
                  >
                    <span
                      className={cn(
                        "flex size-5 shrink-0 items-center justify-center rounded border",
                        i.note ? "border-brand bg-brand text-white" : "border-input bg-surface",
                      )}
                    >
                      {i.note && <Check className="size-3.5" aria-hidden="true" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={cn("block", i.note && "text-ink-muted line-through")}>
                        {i.label}
                      </span>
                      {i.note && <span className="block text-xs text-ink-muted">{i.note}</span>}
                    </span>
                  </button>
                </Form>
              </li>
            ))}
            {d.checklist.length === 0 && (
              <li className="px-5 py-4 text-sm text-ink-muted sm:px-6">
                The list is empty. Add items with "Edit the list".
              </li>
            )}
          </ul>
        </Panel>

        <Panel title="Episode this week">
          {d.guest ? (
            <div className="flex min-w-0 items-center gap-4">
              {d.guest.photo ? (
                <img
                  src={d.guest.photo}
                  alt=""
                  className="size-12 shrink-0 rounded-full object-cover"
                />
              ) : (
                <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-surface-alt font-semibold text-ink-muted">
                  {d.guest.name.slice(0, 1)}
                </span>
              )}
              <div className="min-w-0">
                <Link
                  to={`/admin/guests/${d.guest.id}`}
                  className="block truncate font-semibold hover:text-brand hover:underline"
                >
                  {d.guest.name}
                </Link>
                <p className="truncate text-sm text-ink-muted">
                  {STAGE_NAME[d.guest.status]}
                  {d.guest.recordingDate &&
                    ` · records ${shortDay(d.guest.recordingDate)}${d.guest.recordingTime ? ` ${d.guest.recordingTime}` : ""}`}
                  {d.guest.confirmedAt && " · confirmed"}
                </p>
                {d.guest.episode && (
                  <Link
                    to={`/admin/episodes/${d.guest.episode.id}/edit`}
                    className="text-sm font-semibold text-brand hover:underline"
                  >
                    {d.guest.episode.label} · {d.guest.episode.title}
                  </Link>
                )}
              </div>
            </div>
          ) : (
            <p className="text-sm text-ink-muted">
              No guest picked for this week. A guest whose recording date falls in this week is
              picked on its own.
            </p>
          )}
          <Form method="post" className="grid gap-6">
            <input type="hidden" name="weekId" value={d.weekId} />
            <Field id="guestId" label="Guest">
              {(a) => (
                <select
                  {...a}
                  name="guestId"
                  defaultValue={d.guest?.id ?? ""}
                  key={d.guest?.id ?? "none"}
                  className={select}
                >
                  <option value="">No guest this week</option>
                  {d.choices.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            <Field id="notes" label="Notes for the team">
              {(a) => <Textarea {...a} name="notes" rows={3} defaultValue={d.notes} />}
            </Field>
            <FormActions>
              <Button type="submit" name="intent" value="details" disabled={busy}>
                Save
              </Button>
            </FormActions>
          </Form>
        </Panel>
      </div>
    </Page>
  );
}

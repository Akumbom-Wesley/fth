/**
 * The weekly production rhythm (ARCHITECTURE 5.8, Sprint 8). A production
 * week runs Saturday to Friday:
 *
 *   Sat  equipment checklist
 *   Sun  record
 *   Wed  edit
 *   Thu  clips
 *   Fri  release
 *
 * Dates are Bamenda days (YYYY-MM-DD). Pure, so it can be tested.
 */

export const MILESTONES = ["record", "edit", "clips", "release"] as const;
export type Milestone = (typeof MILESTONES)[number];
export const isMilestone = (v: string): v is Milestone =>
  (MILESTONES as readonly string[]).includes(v);

export const MILESTONE: Record<Milestone, { label: string; day: string; offset: number }> = {
  record: { label: "Record", day: "Sunday", offset: 1 },
  edit: { label: "Edit", day: "Wednesday", offset: 4 },
  clips: { label: "Clips", day: "Thursday", offset: 5 },
  release: { label: "Release", day: "Friday", offset: 6 },
};

/** Days after the Saturday the checklist is due: the Saturday itself. */
export const CHECKLIST_OFFSET = 0;

const toDate = (day: string) => new Date(`${day}T00:00:00Z`);
const toDay = (d: Date) => d.toISOString().slice(0, 10);

export function addDays(day: string, n: number) {
  const d = toDate(day);
  d.setUTCDate(d.getUTCDate() + n);
  return toDay(d);
}

/** The Saturday that starts the production week holding this day. */
export function weekStartFor(day: string) {
  const weekday = toDate(day).getUTCDay(); // 0 Sunday ... 6 Saturday
  return addDays(day, -((weekday + 1) % 7));
}

export const isWeekStart = (day: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(day) && weekStartFor(day) === day;

export type DueState = "done" | "overdue" | "today" | "upcoming";

/** Where one step stands, compared with today. */
export function dueState(dueDay: string, done: boolean, today: string): DueState {
  if (done) return "done";
  if (dueDay < today) return "overdue";
  if (dueDay === today) return "today";
  return "upcoming";
}

/**
 * The whole week at a glance: on track while nothing is overdue. A week
 * still in the future is on track; a past week with steps left is behind.
 */
export function weekState(
  weekStart: string,
  done: Partial<Record<Milestone, boolean>>,
  checklistDone: boolean,
  today: string,
) {
  const steps = [
    dueState(addDays(weekStart, CHECKLIST_OFFSET), checklistDone, today),
    ...MILESTONES.map((m) => dueState(addDays(weekStart, MILESTONE[m].offset), !!done[m], today)),
  ];
  const doneCount = steps.filter((s) => s === "done").length;
  return {
    doneCount,
    total: steps.length,
    behind: steps.includes("overdue"),
    complete: doneCount === steps.length,
  };
}

/** "Sat 19 Dec" for headings and the week list. */
export function shortDay(day: string) {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(toDate(day));
}

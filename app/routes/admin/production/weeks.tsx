import { Link } from "react-router";
import { Empty, Page, PageHeader, Panel } from "~/components/admin/panel";
import { getDb } from "~/db";
import { bamendaToday } from "~/podcast/portal";
import { addDays, shortDay, weekStartFor } from "~/podcast/production";
import { weekList } from "~/podcast/production.server";
import type { Route } from "./+types/weeks";

export const meta = () => [{ title: "Past weeks | Team" }];

export async function loader() {
  const { weeks, activeItems } = await weekList(getDb());
  return { weeks, activeItems, current: weekStartFor(bamendaToday()) };
}

export default function Weeks({ loaderData: d }: Route.ComponentProps) {
  return (
    <Page width="wide">
      <PageHeader
        title="Past weeks"
        description="Every production week, newest first. Open one to see or fix its ticks."
      />
      {d.weeks.length === 0 ? (
        <Empty>No weeks yet. This week appears as soon as someone opens it.</Empty>
      ) : (
        <Panel title="Weeks" flush>
          <ul className="divide-y divide-line">
            {d.weeks.map((w) => {
              const steps = Number(w.ticks);
              const items = Math.min(Number(w.checklistTicks), d.activeItems);
              return (
                <li key={w.id}>
                  <Link
                    to={
                      w.weekStart === d.current
                        ? "/admin/production"
                        : `/admin/production?week=${w.weekStart}`
                    }
                    className="grid gap-1 px-5 py-3 transition-colors hover:bg-surface-alt sm:grid-cols-[12rem_1fr_auto] sm:items-center sm:gap-4 sm:px-6"
                  >
                    <span className="font-semibold tabular-nums">
                      {shortDay(w.weekStart)} to {shortDay(addDays(w.weekStart, 6))}
                    </span>
                    <span className="min-w-0 truncate text-sm text-ink-muted">
                      {w.guest ?? "No guest"}
                      {w.weekStart === d.current && " · this week"}
                    </span>
                    <span className="text-sm text-ink-muted tabular-nums">
                      {steps} of 4 steps · {items} of {d.activeItems} items
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Panel>
      )}
    </Page>
  );
}

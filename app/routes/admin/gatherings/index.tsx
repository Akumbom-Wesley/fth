import { Link } from "react-router";
import { listGatherings } from "~/common-ground/gatherings.server";
import { gatheringState } from "~/common-ground/state";
import { formatBamendaDateTime } from "~/common-ground/time";
import { StateBadge } from "~/components/admin/state-badge";
import { Button } from "~/components/ui/button";
import { getDb } from "~/db";
import type { Route } from "./+types/index";

export async function loader() {
  const gatherings = await listGatherings(getDb());
  return {
    gatherings: gatherings.map((g) => ({
      id: g.id,
      number: g.number,
      title: g.titleEn,
      when: formatBamendaDateTime(g.startsAt, "en"),
      state: gatheringState(g, g.counts),
      seated: g.counts.seated,
      capacity: g.capacity,
      waitlisted: g.counts.waitlisted,
      waitlistLimit: g.waitlistLimit,
    })),
  };
}

export default function Gatherings({ loaderData }: Route.ComponentProps) {
  const { gatherings } = loaderData;
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Common Ground gatherings</h1>
          <p className="mt-2 text-ink-muted">Set up each gathering and follow its applications.</p>
        </div>
        <Button asChild>
          <Link to="/admin/gatherings/new">New gathering</Link>
        </Button>
      </div>

      {gatherings.length === 0 ? (
        <p className="mt-8 rounded-lg border border-dashed border-line bg-surface p-8 text-center text-ink-muted">
          No gatherings yet. Create the first one.
        </p>
      ) : (
        <ul className="mt-8 grid gap-3">
          {gatherings.map((g) => (
            <li key={g.id}>
              <Link
                to={`/admin/gatherings/${g.id}`}
                className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-line bg-surface p-5 transition-colors hover:border-brand"
              >
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">
                    Common Ground #{g.number}
                  </p>
                  <p className="mt-1 text-lg font-semibold">{g.title}</p>
                  <p className="text-sm text-ink-muted">{g.when}</p>
                </div>
                <div className="flex items-center gap-4 text-sm">
                  <span>
                    <strong>{g.seated}</strong>/{g.capacity} places
                  </span>
                  <span className="text-ink-muted">
                    {g.waitlisted}/{g.waitlistLimit} waitlist
                  </span>
                  <StateBadge state={g.state} />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

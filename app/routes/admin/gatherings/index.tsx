import { Link } from "react-router";
import { listGatherings } from "~/common-ground/gatherings.server";
import { gatheringState } from "~/common-ground/state";
import { formatBamendaDateTime } from "~/common-ground/time";
import { Empty, Page, PageHeader } from "~/components/admin/panel";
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
    <Page width="wide">
      <PageHeader
        title="Common Ground gatherings"
        description="Set up each gathering and follow its applications."
        actions={
          <Button asChild>
            <Link to="/admin/gatherings/new">New gathering</Link>
          </Button>
        }
      />

      {gatherings.length === 0 ? (
        <Empty>No gatherings yet. Create the first one.</Empty>
      ) : (
        <ul className="grid gap-3">
          {gatherings.map((g) => (
            <li key={g.id}>
              <Link
                to={`/admin/gatherings/${g.id}`}
                className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-lg border border-line bg-surface px-5 py-4 transition-colors hover:border-brand sm:px-6"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">
                    Common Ground #{g.number}
                  </p>
                  <p className="mt-1 truncate font-semibold">{g.title}</p>
                  <p className="text-sm text-ink-muted">{g.when}</p>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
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
    </Page>
  );
}

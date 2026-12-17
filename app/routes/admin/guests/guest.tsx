import { ExternalLink } from "lucide-react";
import { data, NavLink, Outlet } from "react-router";
import { Badge } from "~/components/ui/badge";
import { getDb } from "~/db";
import { mediaUrl } from "~/lib/media.server";
import { cn } from "~/lib/utils";
import { guestForTeam } from "~/podcast/guests.server";
import { STAGE_NAME } from "~/podcast/pipeline";
import type { Route } from "./+types/guest";

/**
 * One guest in the team area: a header and four tabs, each its own page,
 * so no page tries to do everything (Akumbom, 17 Dec 2026).
 */
export async function loader({ params }: Route.LoaderArgs) {
  const found = await guestForTeam(getDb(), params.id);
  if (!found) throw data(null, { status: 404 });
  const g = found.guest;
  return {
    id: g.id,
    name: g.name,
    subtitle: [g.role, g.organisation].filter(Boolean).join(", "),
    photo: g.photoKey ? mediaUrl(g.photoKey) : null,
    stage: STAGE_NAME[g.status],
    slug: g.slug,
    confirmed: Boolean(g.confirmedAt) && (g.status === "accepted" || g.status === "scheduled"),
  };
}

const TABS = [
  { to: "", label: "Pipeline", end: true },
  { to: "recording", label: "Recording" },
  { to: "after", label: "After the recording" },
  { to: "profile", label: "Profile" },
];

export default function GuestLayout({ loaderData: g }: Route.ComponentProps) {
  return (
    <div className="mx-auto w-full max-w-7xl">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          {g.photo ? (
            <img src={g.photo} alt="" className="size-14 shrink-0 rounded-full object-cover" />
          ) : (
            <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-surface-alt text-lg font-semibold text-ink-muted">
              {g.name.slice(0, 1)}
            </span>
          )}
          <div className="min-w-0">
            <h1 className="truncate text-2xl font-semibold tracking-tight">{g.name}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-ink-muted">
              <Badge variant="secondary">{g.stage}</Badge>
              {g.confirmed && (
                <Badge className="bg-emerald-600 text-white hover:bg-emerald-600">Confirmed</Badge>
              )}
              {g.subtitle && <span className="truncate">{g.subtitle}</span>}
            </div>
          </div>
        </div>
        {g.slug && (
          <a
            href={`/guests/${g.slug}`}
            target="_blank"
            rel="noopener"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline"
          >
            Public page
            <ExternalLink className="size-4" aria-hidden="true" />
          </a>
        )}
      </header>

      <nav
        aria-label="Guest sections"
        className="-mx-1 mt-6 flex gap-1 overflow-x-auto border-line border-b px-1"
      >
        {TABS.map((t) => (
          <NavLink
            key={t.label}
            to={t.to ? `/admin/guests/${g.id}/${t.to}` : `/admin/guests/${g.id}`}
            end={t.end}
            className={({ isActive }) =>
              cn(
                "-mb-px shrink-0 whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-semibold transition-colors",
                isActive
                  ? "border-brand text-brand"
                  : "border-transparent text-ink-muted hover:text-ink",
              )
            }
          >
            {t.label}
          </NavLink>
        ))}
      </nav>

      <div className="mt-6 grid gap-6">
        <Outlet />
      </div>
    </div>
  );
}

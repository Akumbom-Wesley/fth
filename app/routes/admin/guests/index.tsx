import { Link } from "react-router";
import { Badge } from "~/components/ui/badge";
import { getDb } from "~/db";
import { mediaUrl } from "~/lib/media.server";
import { listGuestsForTeam } from "~/podcast/guests.server";
import type { Route } from "./+types/index";

export const meta = () => [{ title: "Guests | Team" }];

export async function loader() {
  const guests = await listGuestsForTeam(getDb());
  return {
    guests: guests.map((g) => ({
      ...g,
      photo: g.photoKey ? mediaUrl(g.photoKey) : null,
      episodes: (g.episodes ?? "")
        .split(",")
        .filter(Boolean)
        .map((n) => `EP${n.padStart(2, "0")}`)
        .join(", "),
    })),
  };
}

export default function Guests({ loaderData }: Route.ComponentProps) {
  return (
    <div>
      <h1 className="text-3xl font-semibold tracking-tight">Guests</h1>
      <p className="mt-2 max-w-prose text-ink-muted">
        Each guest with a published episode has a public page at /guests. Add their photo, profile
        and the links people can follow.
      </p>
      <ul className="mt-8 grid gap-3">
        {loaderData.guests.map((g) => (
          <li key={g.id}>
            <Link
              to={`/admin/guests/${g.id}`}
              className="flex items-center gap-4 rounded-lg border border-line bg-surface p-3 transition-colors hover:border-brand"
            >
              {g.photo ? (
                <img src={g.photo} alt="" className="size-14 rounded-sm object-cover" />
              ) : (
                <div className="flex size-14 items-center justify-center rounded-sm bg-surface-alt text-lg font-semibold text-ink-muted">
                  {g.name.slice(0, 1)}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{g.name}</p>
                <p className="truncate text-sm text-ink-muted">
                  {[g.role, g.organisation].filter(Boolean).join(" · ") || "No role yet"}
                </p>
              </div>
              <div className="hidden flex-wrap items-center gap-2 sm:flex">
                {g.episodes && <Badge variant="secondary">{g.episodes}</Badge>}
                {!g.photo && <Badge variant="outline">No photo</Badge>}
                <Badge variant="outline">
                  {g.links} link{g.links === 1 ? "" : "s"}
                </Badge>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

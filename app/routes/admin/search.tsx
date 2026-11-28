import { CalendarDays, UserRound, UsersRound, Video } from "lucide-react";
import type { ComponentType } from "react";
import { Link } from "react-router";
import { getDb } from "~/db";
import { type SearchHit, searchTeam } from "~/lib/search.server";
import type { Route } from "./+types/search";

export const meta = () => [{ title: "Search | Team" }];

export async function loader({ request }: Route.LoaderArgs) {
  const q = new URL(request.url).searchParams.get("q") ?? "";
  return { q, results: await searchTeam(getDb(), q) };
}

function Group({
  title,
  icon: Icon,
  hits,
}: {
  title: string;
  icon: ComponentType<{ className?: string }>;
  hits: SearchHit[];
}) {
  if (hits.length === 0) return null;
  return (
    <section className="rounded-lg border border-line bg-surface">
      <h2 className="flex items-center gap-2 border-b border-line px-4 py-3 text-sm font-semibold">
        <Icon className="size-4 text-brand" />
        {title}
        <span className="ml-auto text-xs font-medium text-ink-muted">{hits.length}</span>
      </h2>
      <ul className="divide-y divide-line">
        {hits.map((h) => (
          <li key={h.to}>
            <Link to={h.to} className="flex items-center gap-3 px-4 py-3 hover:bg-surface-alt">
              {h.photo !== undefined &&
                (h.photo ? (
                  <img src={h.photo} alt="" className="size-8 shrink-0 rounded-full object-cover" />
                ) : (
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-surface-alt text-xs font-semibold text-ink-muted">
                    {h.title.slice(0, 1)}
                  </span>
                ))}
              <span className="min-w-0">
                <span className="block truncate font-medium">{h.title}</span>
                <span className="block truncate text-sm text-ink-muted">{h.detail}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function Search({ loaderData }: Route.ComponentProps) {
  const { q, results } = loaderData;
  const total =
    results.guests.length +
    results.episodes.length +
    results.gatherings.length +
    results.applicants.length;

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-semibold tracking-tight">
        {q ? `Results for "${q}"` : "Search"}
      </h1>
      <p className="mt-1 text-sm text-ink-muted">
        {q.trim().length < 2
          ? "Type at least two letters in the search box above: a name, a title, an organisation, EP03, or part of a phone number."
          : total === 0
            ? "Nothing found. Try part of a name, or the last digits of a number."
            : `${total} found`}
      </p>
      <div className="mt-6 grid gap-4">
        <Group title="Guests" icon={UsersRound} hits={results.guests} />
        <Group title="Episodes" icon={Video} hits={results.episodes} />
        <Group title="Gatherings" icon={CalendarDays} hits={results.gatherings} />
        <Group title="Common Ground applicants" icon={UserRound} hits={results.applicants} />
      </div>
    </div>
  );
}

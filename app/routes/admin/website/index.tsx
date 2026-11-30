import { ArrowRight } from "lucide-react";
import { Link } from "react-router";
import { Badge } from "~/components/ui/badge";
import { GROUPS, groupOf, keysFor } from "~/content/groups";
import { textCounts } from "~/content/texts.server";
import { getDb } from "~/db";
import type { Route } from "./+types/index";

export const meta = () => [{ title: "Website CMS | Team" }];

export async function loader() {
  const rows = await textCounts(getDb());
  const stats = new Map<string, { edited: number; drafts: number }>();
  for (const r of rows) {
    const g = groupOf(r.key);
    if (!g) continue;
    const s = stats.get(g.id) ?? { edited: 0, drafts: 0 };
    if (r.en || r.fr) s.edited += 1;
    if (r.hasDraft) s.drafts += 1;
    stats.set(g.id, s);
  }
  return {
    groups: GROUPS.map((g) => ({
      id: g.id,
      title: g.title,
      description: g.description,
      total: keysFor(g).length,
      ...(stats.get(g.id) ?? { edited: 0, drafts: 0 }),
    })),
  };
}

export default function Website({ loaderData }: Route.ComponentProps) {
  const drafts = loaderData.groups.reduce((n, g) => n + g.drafts, 0);
  return (
    <div className="max-w-4xl">
      <h1 className="text-2xl font-semibold tracking-tight">Website CMS</h1>
      <p className="mt-1 max-w-prose text-sm text-ink-muted">
        Every text on the public site, in English and French. Changes are saved as drafts first.
        Preview them on the real page, then publish to put them live.
      </p>
      {drafts > 0 && (
        <p className="mt-4 rounded-md bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
          {drafts} draft{drafts === 1 ? "" : "s"} waiting to be published.
        </p>
      )}
      <ul className="mt-6 grid gap-3 sm:grid-cols-2">
        {loaderData.groups.map((g) => (
          <li key={g.id}>
            <Link
              to={`/admin/website/${g.id}`}
              className="group flex h-full flex-col rounded-lg border border-line bg-surface p-4 transition-colors hover:border-brand"
            >
              <span className="flex items-start justify-between gap-3">
                <span className="font-semibold">{g.title}</span>
                <ArrowRight
                  className="mt-0.5 size-4 shrink-0 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:text-brand"
                  aria-hidden="true"
                />
              </span>
              <span className="mt-1 text-sm text-ink-muted">{g.description}</span>
              <span className="mt-3 flex flex-wrap gap-1.5">
                <Badge variant="outline">{g.total} texts</Badge>
                {g.edited > 0 && <Badge variant="secondary">{g.edited} edited</Badge>}
                {g.drafts > 0 && (
                  <Badge className="bg-amber-500 text-white hover:bg-amber-500">
                    {g.drafts} draft{g.drafts === 1 ? "" : "s"}
                  </Badge>
                )}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

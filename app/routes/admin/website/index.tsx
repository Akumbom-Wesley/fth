import { ArrowRight } from "lucide-react";
import { Link } from "react-router";
import { Page, PageHeader } from "~/components/admin/panel";
import { Badge } from "~/components/ui/badge";
import { GROUPS, groupOf, keysFor } from "~/content/groups";
import { textCounts } from "~/content/texts.server";
import { getDb } from "~/db";
import type { Route } from "./+types/index";

export const meta = () => [{ title: "Website CMS | Team" }];

const SETTINGS_AREAS = [
  {
    id: "brand",
    title: "Brand and logo",
    description: "Header and footer logos, and the picture shown when the site is shared.",
  },
  {
    id: "menus",
    title: "Menus",
    description: "Order of the header menu and footer links, and which ones show.",
  },
  {
    id: "home",
    title: "Home page layout",
    description:
      "Order of the home page sections, which ones show, the featured episode and the About photo.",
  },
  {
    id: "contact",
    title: "Contact and social",
    description: "WhatsApp number, email, YouTube, Instagram, TikTok, Facebook and LinkedIn.",
  },
  {
    id: "announcement",
    title: "Announcement bar",
    description: "A short message with a link at the top of every page, in English and French.",
  },
];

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

const card =
  "group flex h-full min-w-0 flex-col rounded-lg border border-line bg-surface p-5 transition-colors hover:border-brand";

function CardTitle({ children }: { children: string }) {
  return (
    <span className="flex items-start justify-between gap-3">
      <span className="min-w-0 font-semibold">{children}</span>
      <ArrowRight
        className="mt-0.5 size-4 shrink-0 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:text-brand"
        aria-hidden="true"
      />
    </span>
  );
}

export default function Website({ loaderData }: Route.ComponentProps) {
  const drafts = loaderData.groups.reduce((n, g) => n + g.drafts, 0);
  return (
    <Page width="wide">
      <PageHeader
        title="Website CMS"
        description="Everything visitors see: the logo, menus, home page layout, contact links and every text, in English and French. Changes are saved as drafts first. Preview them on the real page, then publish to put them live."
        actions={
          drafts > 0 && (
            <Badge className="bg-amber-500 text-white hover:bg-amber-500">
              {drafts} draft{drafts === 1 ? "" : "s"} waiting to be published
            </Badge>
          )
        }
      />

      <section className="grid gap-3">
        <h2 className="font-semibold">Look, menus and layout</h2>
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {SETTINGS_AREAS.map((a) => (
            <li key={a.id} className="min-w-0">
              <Link to={`/admin/website/settings/${a.id}`} className={card}>
                <CardTitle>{a.title}</CardTitle>
                <span className="mt-1 text-sm text-ink-muted">{a.description}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="grid gap-3">
        <h2 className="font-semibold">Texts, page by page</h2>
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {loaderData.groups.map((g) => (
            <li key={g.id} className="min-w-0">
              <Link to={`/admin/website/${g.id}`} className={card}>
                <CardTitle>{g.title}</CardTitle>
                <span className="mt-1 text-sm text-ink-muted">{g.description}</span>
                <span className="mt-auto flex flex-wrap gap-1.5 pt-4">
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
      </section>
    </Page>
  );
}

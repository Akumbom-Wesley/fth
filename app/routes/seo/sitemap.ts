import { getDb } from "~/db";
import { PUBLIC_PAGES, sitemap } from "~/lib/seo";
import { publishedEpisodes } from "~/podcast/episodes.server";
import { publicGuests } from "~/podcast/guests.server";
import type { Route } from "./+types/sitemap";

export async function loader({ request }: Route.LoaderArgs) {
  const [episodes, guests] = await Promise.all([publishedEpisodes(getDb()), publicGuests(getDb())]);
  const paths = [
    ...PUBLIC_PAGES.map((path) => ({ path })),
    ...episodes.map((e) => ({ path: `/episodes/${e.slug}`, lastmod: e.releasedOn ?? undefined })),
    ...guests.map((g) => ({ path: `/guests/${g.slug}` })),
  ];
  return new Response(sitemap(new URL(request.url).origin, paths), {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}

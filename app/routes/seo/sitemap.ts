import { getDb } from "~/db";
import { PUBLIC_PAGES, sitemap } from "~/lib/seo";
import { publishedEpisodes } from "~/podcast/episodes.server";
import type { Route } from "./+types/sitemap";

export async function loader({ request }: Route.LoaderArgs) {
  const episodes = await publishedEpisodes(getDb());
  const paths = [
    ...PUBLIC_PAGES.map((path) => ({ path })),
    ...episodes.map((e) => ({ path: `/episodes/${e.slug}`, lastmod: e.releasedOn ?? undefined })),
  ];
  return new Response(sitemap(new URL(request.url).origin, paths), {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}

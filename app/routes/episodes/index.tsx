import { localeOf } from "~/common-ground/public.server";
import { EpisodeCard } from "~/components/podcast/episode-card";
import { getDb } from "~/db";
import { useT } from "~/i18n";
import { pageMeta, siteOrigin } from "~/lib/meta";
import { publishedEpisodes, syncIfStale } from "~/podcast/episodes.server";
import { toPublicEpisode } from "~/podcast/public.server";
import type { Route } from "./+types/index";

export const meta = ({ location, matches }: Route.MetaArgs) =>
  pageMeta(location.pathname, "episodes.metaTitle", "episodes.metaDescription", {
    origin: siteOrigin(matches),
  });

export async function loader({ params }: Route.LoaderArgs) {
  const locale = localeOf(params.lang);
  await syncIfStale(getDb());
  const episodes = await publishedEpisodes(getDb());
  return { episodes: episodes.map((e) => toPublicEpisode(e, locale)) };
}

export default function Episodes({ loaderData }: Route.ComponentProps) {
  const t = useT();
  const { episodes } = loaderData;
  return (
    <div className="mx-auto w-full max-w-page px-5 py-14 sm:px-8 sm:py-20">
      <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">{t("episodes.title")}</h1>
      <p className="mt-3 text-lg text-ink-muted">{t("episodes.intro")}</p>
      {episodes.length === 0 ? (
        <p className="mt-10 text-ink-muted">{t("episodes.none")}</p>
      ) : (
        <div className="mt-10 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {episodes.map((e) => (
            <EpisodeCard key={e.slug} e={e} />
          ))}
        </div>
      )}
    </div>
  );
}

import { redirect } from "react-router";
import { teamMemberContext } from "~/auth/session.server";
import { EpisodeForm } from "~/components/admin/episode-form";
import { Page, PageHeader } from "~/components/admin/panel";
import { getDb } from "~/db";
import { logAudit, requestIp } from "~/lib/audit.server";
import { parseEpisodeForm } from "~/podcast/episode-form.server";
import { conflicts, getVideo, nextEpisodeNumber, saveEpisode } from "~/podcast/episodes.server";
import { suggestFromVideo } from "~/podcast/youtube";
import type { Route } from "./+types/new";

export const meta = () => [{ title: "New episode | Team" }];

export async function loader({ request }: Route.LoaderArgs) {
  const db = getDb();
  const videoId = new URL(request.url).searchParams.get("video");
  const video = videoId ? await getVideo(db, videoId) : undefined;
  const number = await nextEpisodeNumber(db);
  return {
    values: {
      number,
      status: "draft",
      ...(video ? { ...suggestFromVideo(video), youtube: video.videoId } : {}),
    },
  };
}

export async function action({ request, context }: Route.ActionArgs) {
  const member = context.get(teamMemberContext);
  if (!member) throw redirect("/auth/sign-in");
  const db = getDb();
  const parsed = parseEpisodeForm(await request.formData());
  if (!parsed.ok) return { errors: parsed.errors, values: parsed.values };
  const clash = await conflicts(db, parsed.data);
  if (Object.keys(clash).length > 0) {
    return { errors: clash, values: { ...parsed.data, youtube: parsed.data.youtube ?? "" } };
  }
  const id = await saveEpisode(db, parsed.data, { createdBy: member.id });
  await logAudit(db, {
    actorType: "team",
    actorId: member.id,
    action: "episode.created",
    targetType: "episode",
    targetId: id,
    details: { number: parsed.data.number, status: parsed.data.status },
    ip: requestIp(request),
  });
  throw redirect("/admin/episodes");
}

export default function NewEpisode({ loaderData, actionData }: Route.ComponentProps) {
  return (
    <Page width="form">
      <PageHeader title="New episode" />
      <EpisodeForm
        values={actionData?.values ?? loaderData.values}
        errors={actionData?.errors ?? {}}
        submitLabel="Save episode"
      />
    </Page>
  );
}

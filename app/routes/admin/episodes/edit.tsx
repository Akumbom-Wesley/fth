import { data, Link, redirect } from "react-router";
import { teamMemberContext } from "~/auth/session.server";
import { EpisodeForm } from "~/components/admin/episode-form";
import { getDb } from "~/db";
import { logAudit, requestIp } from "~/lib/audit.server";
import { parseEpisodeForm } from "~/podcast/episode-form.server";
import { conflicts, getEpisode, saveEpisode } from "~/podcast/episodes.server";
import { episodeLabel } from "~/podcast/slug";
import type { Route } from "./+types/edit";

export const meta = () => [{ title: "Edit episode | Team" }];

export async function loader({ params }: Route.LoaderArgs) {
  const e = await getEpisode(getDb(), params.id);
  if (!e) throw data(null, { status: 404 });
  return {
    id: e.id,
    label: episodeLabel(e.number),
    slug: e.slug,
    published: e.status === "published",
    values: {
      number: e.number,
      title: e.title,
      guestName: e.guestName ?? "",
      guestRole: e.guestRole ?? "",
      guestBioEn: e.guestBioEn ?? "",
      guestBioFr: e.guestBioFr ?? "",
      summaryEn: e.summaryEn,
      summaryFr: e.summaryFr,
      youtube: e.youtubeVideoId ?? "",
      topic: e.topic,
      releasedOn: e.releasedOn ?? "",
      status: e.status,
    },
  };
}

export async function action({ request, params, context }: Route.ActionArgs) {
  const member = context.get(teamMemberContext);
  if (!member) throw redirect("/auth/sign-in");
  const db = getDb();
  const existing = await getEpisode(db, params.id);
  if (!existing) throw data(null, { status: 404 });
  const parsed = parseEpisodeForm(await request.formData());
  if (!parsed.ok) return { errors: parsed.errors, values: parsed.values };
  const clash = await conflicts(db, parsed.data, existing.id);
  if (Object.keys(clash).length > 0) {
    return { errors: clash, values: { ...parsed.data, youtube: parsed.data.youtube ?? "" } };
  }
  await saveEpisode(db, parsed.data, {
    id: existing.id,
    guestId: existing.guestId,
    createdBy: member.id,
  });
  await logAudit(db, {
    actorType: "team",
    actorId: member.id,
    action: "episode.updated",
    targetType: "episode",
    targetId: existing.id,
    details: { number: parsed.data.number, status: parsed.data.status },
    ip: requestIp(request),
  });
  throw redirect("/admin/episodes");
}

export default function EditEpisode({ loaderData, actionData }: Route.ComponentProps) {
  return (
    <div>
      <Link to="/admin/episodes" className="text-sm font-semibold text-brand hover:underline">
        All episodes
      </Link>
      <div className="mt-3 mb-8 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold tracking-tight">Edit {loaderData.label}</h1>
        {loaderData.published && (
          <a
            href={`/episodes/${loaderData.slug}`}
            className="text-sm font-semibold text-brand hover:underline"
          >
            See it on the website
          </a>
        )}
      </div>
      <EpisodeForm
        values={actionData?.values ?? loaderData.values}
        errors={actionData?.errors ?? {}}
        submitLabel="Save changes"
      />
    </div>
  );
}

import { data, Form, Link, redirect, useNavigation } from "react-router";
import { teamMemberContext } from "~/auth/session.server";
import { Notice, Page, PageHeader, Panel } from "~/components/admin/panel";
import { Alert, AlertDescription } from "~/components/ui/alert";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { getDb } from "~/db";
import { logAudit, requestIp } from "~/lib/audit.server";
import { dismissVideo, listEpisodes, newVideos, syncYouTube } from "~/podcast/episodes.server";
import { episodeLabel } from "~/podcast/slug";
import { thumbnailUrl } from "~/podcast/youtube";
import type { Route } from "./+types/index";

export const meta = () => [{ title: "Episodes | Team" }];

const day = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Africa/Douala",
});

export async function loader() {
  const db = getDb();
  const [episodes, videos] = await Promise.all([listEpisodes(db), newVideos(db)]);
  return {
    episodes: episodes.map((e) => ({
      id: e.id,
      label: episodeLabel(e.number),
      title: e.title,
      guestName: e.guestName,
      status: e.status,
      releasedOn: e.releasedOn ? day.format(new Date(e.releasedOn)) : "",
      thumb: e.youtubeVideoId ? thumbnailUrl(e.youtubeVideoId) : null,
    })),
    videos: videos.map((v) => ({
      ...v,
      published: day.format(new Date(v.publishedAt)),
      thumb: thumbnailUrl(v.videoId),
    })),
  };
}

export async function action({ request, context }: Route.ActionArgs) {
  const member = context.get(teamMemberContext);
  if (!member) throw redirect("/auth/sign-in");
  const form = await request.formData();
  const intent = form.get("intent");
  const db = getDb();

  if (intent === "sync") {
    try {
      const r = await syncYouTube(db);
      return {
        notice:
          r.published === 0
            ? "Checked YouTube. Nothing new."
            : `Checked YouTube. Published ${r.published} new episode${r.published === 1 ? "" : "s"}. Check the details below.`,
      };
    } catch {
      return { error: "Couldn't reach YouTube just now. Try again in a minute." };
    }
  }
  if (intent === "dismiss") {
    const videoId = String(form.get("videoId") ?? "");
    await dismissVideo(db, videoId);
    await logAudit(db, {
      actorType: "team",
      actorId: member.id,
      action: "video.dismissed",
      targetType: "youtube_video",
      targetId: videoId,
      ip: requestIp(request),
    });
    return { notice: "Set aside. It won't show here again." };
  }
  throw data(null, { status: 400 });
}

export default function Episodes({ loaderData, actionData }: Route.ComponentProps) {
  const { episodes, videos } = loaderData;
  const busy = useNavigation().state !== "idle";

  return (
    <Page width="wide">
      <PageHeader
        title="Episodes"
        description="Every new full-length YouTube video becomes a published episode on its own, within the hour. Shorts never do. Open an episode to add the guest's role and bio, or set it to Draft to hide it."
        actions={
          <>
            <Form method="post">
              <Button type="submit" name="intent" value="sync" variant="outline" disabled={busy}>
                Check YouTube now
              </Button>
            </Form>
            <Button asChild>
              <Link to="/admin/episodes/new">New episode</Link>
            </Button>
          </>
        }
      />

      <Notice result={actionData} />
      {actionData && "error" in actionData && (
        <Alert variant="destructive">
          <AlertDescription>{actionData.error}</AlertDescription>
        </Alert>
      )}

      {videos.length > 0 && (
        <Panel
          title="Not yet on the website"
          description="Turn each one into an episode, or set it aside if it isn't one (a trailer, for example)."
          flush
        >
          <ul className="divide-y divide-line">
            {videos.map((v) => (
              <li
                key={v.videoId}
                className="flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-4 sm:px-6"
              >
                <img
                  src={v.thumb}
                  alt=""
                  width={160}
                  height={90}
                  loading="lazy"
                  className="shimmer aspect-video w-28 shrink-0 rounded object-cover"
                />
                <div className="min-w-0 flex-1 basis-40">
                  <p className="font-semibold break-words">{v.title}</p>
                  <p className="text-sm text-ink-muted">
                    {v.published}
                    {v.views !== null ? ` · ${v.views} views` : ""}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button asChild size="sm">
                    <Link to={`/admin/episodes/new?video=${v.videoId}`}>Make an episode</Link>
                  </Button>
                  <Form method="post">
                    <input type="hidden" name="videoId" value={v.videoId} />
                    <Button
                      type="submit"
                      name="intent"
                      value="dismiss"
                      size="sm"
                      variant="ghost"
                      disabled={busy}
                    >
                      Not an episode
                    </Button>
                  </Form>
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <Panel title="All episodes" flush>
        {episodes.length === 0 ? (
          <p className="p-8 text-center text-sm text-ink-muted">
            No episodes yet. Press "Check YouTube now".
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {episodes.map((e) => (
              <li key={e.id}>
                <Link
                  to={`/admin/episodes/${e.id}/edit`}
                  className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-surface-alt sm:px-6"
                >
                  {e.thumb ? (
                    <img
                      src={e.thumb}
                      alt=""
                      width={160}
                      height={90}
                      loading="lazy"
                      className="shimmer aspect-video w-20 shrink-0 rounded object-cover sm:w-24"
                    />
                  ) : (
                    <div className="aspect-video w-20 shrink-0 rounded bg-surface-alt sm:w-24" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">
                      {e.label}
                      {e.releasedOn ? ` · ${e.releasedOn}` : ""}
                    </p>
                    <p className="truncate font-semibold">{e.title}</p>
                    <p className="truncate text-sm text-ink-muted">{e.guestName}</p>
                  </div>
                  <span className="shrink-0">
                    {e.status === "published" ? (
                      <Badge>Published</Badge>
                    ) : (
                      <Badge variant="outline">Draft</Badge>
                    )}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </Page>
  );
}

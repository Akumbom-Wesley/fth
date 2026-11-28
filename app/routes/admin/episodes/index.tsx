import { data, Form, Link, redirect, useNavigation } from "react-router";
import { teamMemberContext } from "~/auth/session.server";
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
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Episodes</h1>
          <p className="mt-2 text-ink-muted">
            Every new full-length YouTube video becomes a published episode on its own, within the
            hour. Shorts never do. Open an episode to add the guest's role and bio, or set it to
            Draft to hide it.
          </p>
        </div>
        <div className="flex gap-2">
          <Form method="post">
            <Button type="submit" name="intent" value="sync" variant="outline" disabled={busy}>
              Check YouTube now
            </Button>
          </Form>
          <Button asChild>
            <Link to="/admin/episodes/new">New episode</Link>
          </Button>
        </div>
      </div>

      {actionData && "notice" in actionData && (
        <Alert className="mt-6">
          <AlertDescription>{actionData.notice}</AlertDescription>
        </Alert>
      )}
      {actionData && "error" in actionData && (
        <Alert variant="destructive" className="mt-6">
          <AlertDescription>{actionData.error}</AlertDescription>
        </Alert>
      )}

      {videos.length > 0 && (
        <section className="mt-8">
          <h2 className="text-xl font-semibold tracking-tight">Not yet on the website</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Turn each one into an episode, or set it aside if it isn't one (a trailer, for example).
          </p>
          <ul className="mt-4 grid gap-3">
            {videos.map((v) => (
              <li
                key={v.videoId}
                className="flex flex-wrap items-center gap-4 rounded-lg border border-line bg-surface p-3"
              >
                <img
                  src={v.thumb}
                  alt=""
                  width={160}
                  height={90}
                  loading="lazy"
                  className="shimmer aspect-video w-32 rounded object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{v.title}</p>
                  <p className="text-sm text-ink-muted">
                    {v.published}
                    {v.views !== null ? ` · ${v.views} views` : ""}
                  </p>
                </div>
                <div className="flex gap-2">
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
        </section>
      )}

      <section className="mt-10">
        <h2 className="text-xl font-semibold tracking-tight">All episodes</h2>
        {episodes.length === 0 ? (
          <p className="mt-4 rounded-lg border border-dashed border-line bg-surface p-8 text-center text-ink-muted">
            No episodes yet. Press "Check YouTube now".
          </p>
        ) : (
          <ul className="mt-4 grid gap-3">
            {episodes.map((e) => (
              <li key={e.id}>
                <Link
                  to={`/admin/episodes/${e.id}/edit`}
                  className="flex items-center gap-4 rounded-lg border border-line bg-surface p-3 transition-colors hover:border-brand"
                >
                  {e.thumb ? (
                    <img
                      src={e.thumb}
                      alt=""
                      width={160}
                      height={90}
                      loading="lazy"
                      className="shimmer aspect-video w-24 rounded object-cover"
                    />
                  ) : (
                    <div className="aspect-video w-24 rounded bg-surface-alt" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">
                      {e.label}
                      {e.releasedOn ? ` · ${e.releasedOn}` : ""}
                    </p>
                    <p className="font-semibold">{e.title}</p>
                    <p className="text-sm text-ink-muted">{e.guestName}</p>
                  </div>
                  {e.status === "published" ? (
                    <Badge>Published</Badge>
                  ) : (
                    <Badge variant="outline">Draft</Badge>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

import { desc, eq, sql } from "drizzle-orm";
import {
  CalendarDays,
  CalendarPlus,
  ExternalLink,
  ListPlus,
  type LucideIcon,
  RefreshCw,
  Send,
  UserPlus,
  UsersRound,
  Video,
} from "lucide-react";
import { Form, Link, redirect, useNavigation } from "react-router";
import { teamMemberContext } from "~/auth/session.server";
import { countsFor, nextPublicGathering } from "~/common-ground/gatherings.server";
import { formatBamendaDateTime } from "~/common-ground/time";
import { getDb, schema } from "~/db";
import { actorLabel, LABELS } from "~/lib/audit-labels";
import { cn } from "~/lib/utils";
import { syncYouTube } from "~/podcast/episodes.server";
import { COLUMNS } from "~/podcast/pipeline";
import { episodeLabel } from "~/podcast/slug";
import { thumbnailUrl } from "~/podcast/youtube";
import type { Route } from "./+types/index";

export const meta = () => [{ title: "Overview | Team" }];

const shortDay = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(`${iso}T00:00:00Z`));
const when = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Douala",
  }).format(new Date(iso));

export async function loader({ context }: Route.LoaderArgs) {
  const member = context.get(teamMemberContext);
  const db = getDb();
  const weekAgo = new Date(Date.now() - 7 * 86400_000).toISOString();
  const today = new Date().toISOString().slice(0, 10);

  const [episodes, latest, stages, nextRecording, queue, gathering, activity] = await Promise.all([
    db
      .select({
        count: sql<number>`count(*)`,
        views: sql<number>`coalesce(sum(${schema.youtubeVideos.views}), 0)`,
      })
      .from(schema.episodes)
      .leftJoin(
        schema.youtubeVideos,
        eq(schema.youtubeVideos.videoId, schema.episodes.youtubeVideoId),
      )
      .where(eq(schema.episodes.status, "published")),
    db
      .select({
        number: schema.episodes.number,
        title: schema.episodes.title,
        videoId: schema.episodes.youtubeVideoId,
        id: schema.episodes.id,
        guest: schema.guests.name,
        views: schema.youtubeVideos.views,
      })
      .from(schema.episodes)
      .leftJoin(schema.guests, eq(schema.guests.id, schema.episodes.guestId))
      .leftJoin(
        schema.youtubeVideos,
        eq(schema.youtubeVideos.videoId, schema.episodes.youtubeVideoId),
      )
      .where(eq(schema.episodes.status, "published"))
      .orderBy(desc(schema.episodes.number))
      .limit(1),
    db
      .select({ status: schema.guests.status, n: sql<number>`count(*)` })
      .from(schema.guests)
      .groupBy(schema.guests.status),
    db
      .select({ name: schema.guests.name, date: schema.guests.recordingDate, id: schema.guests.id })
      .from(schema.guests)
      .where(
        sql`${schema.guests.status} = 'scheduled' AND ${schema.guests.recordingDate} >= ${today}`,
      )
      .orderBy(schema.guests.recordingDate)
      .limit(1),
    db
      .select({
        waiting: sql<number>`sum(case when ${schema.outboundMessages.status} in ('queued','opened') then 1 else 0 end)`,
        sentWeek: sql<number>`sum(case when ${schema.outboundMessages.status} = 'sent' and ${schema.outboundMessages.doneAt} > ${weekAgo} then 1 else 0 end)`,
      })
      .from(schema.outboundMessages),
    nextPublicGathering(db),
    db
      .select({
        at: schema.auditLog.at,
        action: schema.auditLog.action,
        actorType: schema.auditLog.actorType,
        name: schema.teamMembers.name,
      })
      .from(schema.auditLog)
      .leftJoin(schema.teamMembers, eq(schema.teamMembers.id, schema.auditLog.actorId))
      .orderBy(desc(schema.auditLog.id))
      .limit(7),
  ]);

  const byStage = Object.fromEntries(stages.map((s) => [s.status, Number(s.n)]));
  const g = gathering ? { ...gathering, counts: await countsFor(db, gathering.id) } : null;
  const ep = latest[0];

  return {
    firstName: member?.name.split(" ")[0] ?? "",
    episodes: { count: Number(episodes[0]?.count ?? 0), views: Number(episodes[0]?.views ?? 0) },
    latest: ep
      ? {
          id: ep.id,
          label: episodeLabel(ep.number),
          title: ep.title,
          guest: ep.guest ?? "",
          views: ep.views,
          thumb: ep.videoId ? thumbnailUrl(ep.videoId, "large") : null,
        }
      : null,
    pipeline: {
      open: (byStage.request_sent ?? 0) + (byStage.accepted ?? 0),
      scheduled: byStage.scheduled ?? 0,
      prospects: byStage.prospect ?? 0,
      next: nextRecording[0]?.date
        ? {
            name: nextRecording[0].name,
            day: shortDay(nextRecording[0].date),
            id: nextRecording[0].id,
          }
        : null,
      columns: COLUMNS.map((c) => ({
        title: c.title,
        n: c.stages.reduce((sum, s) => sum + (byStage[s] ?? 0), 0),
      })),
    },
    queue: { waiting: Number(queue[0]?.waiting ?? 0), sentWeek: Number(queue[0]?.sentWeek ?? 0) },
    gathering: g
      ? {
          id: g.id,
          number: g.number,
          title: g.titleEn,
          when: formatBamendaDateTime(g.startsAt, "en"),
          taken: g.counts.seated,
          capacity: g.capacity,
          waitlisted: g.counts.waitlisted,
        }
      : null,
    activity: activity.map((a) => ({
      at: when(a.at),
      text: LABELS[a.action] ?? a.action,
      who: actorLabel(a.actorType, a.name),
    })),
  };
}

export async function action({ context }: Route.ActionArgs) {
  if (!context.get(teamMemberContext)) throw redirect("/auth/sign-in");
  try {
    const r = await syncYouTube(getDb());
    return {
      notice:
        r.published === 0
          ? "Checked YouTube. Nothing new."
          : `Published ${r.published} new episode${r.published === 1 ? "" : "s"} from YouTube.`,
    };
  } catch {
    return { notice: "Couldn't reach YouTube just now. Try again in a minute." };
  }
}

/** Colour per section, so each card reads at a glance. Admin only (ADR 0008). */
const TONE = {
  green: {
    card: "bg-emerald-50 ring-emerald-100",
    icon: "bg-emerald-600 text-white",
    chip: "bg-emerald-100 text-emerald-800",
  },
  blue: {
    card: "bg-sky-50 ring-sky-100",
    icon: "bg-sky-600 text-white",
    chip: "bg-sky-100 text-sky-800",
  },
  amber: {
    card: "bg-amber-50 ring-amber-100",
    icon: "bg-amber-500 text-white",
    chip: "bg-amber-100 text-amber-800",
  },
  violet: {
    card: "bg-violet-50 ring-violet-100",
    icon: "bg-violet-600 text-white",
    chip: "bg-violet-100 text-violet-800",
  },
} as const;

/** One short label, one number, one short chip. Nothing else. */
function Stat({
  tone,
  icon: Icon,
  value,
  label,
  chip,
  to,
}: {
  tone: keyof typeof TONE;
  icon: LucideIcon;
  value: string;
  label: string;
  chip: string;
  to: string;
}) {
  const t = TONE[tone];
  return (
    <Link
      to={to}
      className={cn(
        "group block min-w-0 rounded-xl p-4 ring-1 transition-transform hover:-translate-y-0.5",
        t.card,
      )}
    >
      <span className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-ink-muted">{label}</span>
        <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-lg", t.icon)}>
          <Icon className="size-3.5" aria-hidden="true" />
        </span>
      </span>
      <span className="mt-2 block text-2xl font-semibold leading-none tracking-tight">{value}</span>
      <span
        className={cn(
          "mt-3 inline-block max-w-full truncate rounded-full px-2 py-0.5 text-xs font-semibold",
          t.chip,
        )}
      >
        {chip}
      </span>
    </Link>
  );
}

function Action({
  to,
  icon: Icon,
  label,
  external,
}: {
  to: string;
  icon: LucideIcon;
  label: string;
  external?: boolean;
}) {
  const className =
    "flex items-center gap-3 rounded-lg border border-line bg-surface px-4 py-3 text-sm font-semibold transition-colors hover:border-brand hover:text-brand";
  const inner = (
    <>
      <span className="flex size-8 items-center justify-center rounded-md bg-brand-tint text-brand">
        <Icon className="size-4" aria-hidden="true" />
      </span>
      {label}
    </>
  );
  return external ? (
    <a href={to} target="_blank" rel="noopener noreferrer" className={className}>
      {inner}
    </a>
  ) : (
    <Link to={to} className={className}>
      {inner}
    </Link>
  );
}

export default function Overview({ loaderData, actionData }: Route.ComponentProps) {
  const d = loaderData;
  const busy = useNavigation().state !== "idle";
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const maxCol = Math.max(1, ...d.pipeline.columns.map((c) => c.n));

  return (
    <div className="grid gap-8">
      <div>
        <p className="text-sm text-ink-muted">
          {new Intl.DateTimeFormat("en-GB", {
            weekday: "long",
            day: "numeric",
            month: "long",
            timeZone: "Africa/Douala",
          }).format(new Date())}
        </p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">
          {greeting}, {d.firstName}
        </h1>
      </div>

      {/* Statistics */}
      <section aria-label="Statistics" className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat
          tone="green"
          icon={Video}
          value={String(d.episodes.count)}
          label="Episodes"
          chip={`${new Intl.NumberFormat("en", { notation: "compact" }).format(d.episodes.views)} views`}
          to="/admin/episodes"
        />
        <Stat
          tone="blue"
          icon={UsersRound}
          value={String(d.pipeline.open)}
          label="Requests"
          chip={
            d.pipeline.next ? `Next ${d.pipeline.next.day}` : `${d.pipeline.scheduled} scheduled`
          }
          to="/admin/guests"
        />
        <Stat
          tone="amber"
          icon={Send}
          value={String(d.queue.waiting)}
          label="To send"
          chip={`${d.queue.sentWeek} this week`}
          to="/admin/queue"
        />
        <Stat
          tone="violet"
          icon={CalendarDays}
          value={d.gathering ? `${d.gathering.taken}/${d.gathering.capacity}` : "0"}
          label="Places"
          chip={
            d.gathering
              ? `#${d.gathering.number} · ${d.gathering.waitlisted} waiting`
              : "No gathering"
          }
          to={d.gathering ? `/admin/gatherings/${d.gathering.id}` : "/admin/gatherings"}
        />
      </section>

      {/* Quick actions */}
      <section aria-labelledby="quick">
        <h2 id="quick" className="text-sm font-semibold">
          Quick actions
        </h2>
        {actionData?.notice && (
          <p className="mt-2 rounded-md bg-brand-tint px-3 py-2 text-sm text-brand">
            {actionData.notice}
          </p>
        )}
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Action to="/admin/guests/new" icon={UserPlus} label="Add a prospect" />
          <Action to="/admin/guests/bulk" icon={ListPlus} label="Bulk guest requests" />
          <Action
            to="/admin/queue"
            icon={Send}
            label={
              d.queue.waiting > 0
                ? `Send ${d.queue.waiting} waiting messages`
                : "Open the send queue"
            }
          />
          <Action to="/admin/gatherings/new" icon={CalendarPlus} label="New gathering" />
          <Form method="post">
            <button
              type="submit"
              disabled={busy}
              className="flex w-full items-center gap-3 rounded-lg border border-line bg-surface px-4 py-3 text-left text-sm font-semibold transition-colors hover:border-brand hover:text-brand disabled:opacity-60"
            >
              <span className="flex size-8 items-center justify-center rounded-md bg-brand-tint text-brand">
                <RefreshCw className={cn("size-4", busy && "animate-spin")} aria-hidden="true" />
              </span>
              Check YouTube for new episodes
            </button>
          </Form>
          <Action to="/" icon={ExternalLink} label="View the website" external />
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
        {/* Pipeline at a glance */}
        <section aria-labelledby="glance" className="rounded-lg border border-line bg-surface p-5">
          <div className="flex items-center justify-between">
            <h2 id="glance" className="text-sm font-semibold">
              Guest pipeline
            </h2>
            <Link to="/admin/guests" className="text-xs font-semibold text-brand hover:underline">
              Open the board
            </Link>
          </div>
          <ul className="mt-4 grid gap-2.5">
            {d.pipeline.columns.map((c) => (
              <li
                key={c.title}
                className="grid grid-cols-[9rem_1fr_2rem] items-center gap-3 text-sm"
              >
                <span className="truncate text-ink-muted">{c.title}</span>
                <span className="h-2 overflow-hidden rounded-full bg-surface-alt">
                  <span
                    className="block h-full rounded-full bg-brand"
                    style={{ width: `${(c.n / maxCol) * 100}%` }}
                  />
                </span>
                <span className="text-right font-semibold">{c.n}</span>
              </li>
            ))}
          </ul>
          {d.pipeline.next && (
            <p className="mt-4 text-sm text-ink-muted">
              Next recording:{" "}
              <Link
                to={`/admin/guests/${d.pipeline.next.id}`}
                className="font-semibold text-ink hover:text-brand"
              >
                {d.pipeline.next.name}
              </Link>
              , {d.pipeline.next.day}
            </p>
          )}
        </section>

        {/* Latest episode */}
        {d.latest && (
          <section
            aria-labelledby="latest"
            className="overflow-hidden rounded-lg border border-line bg-surface"
          >
            {d.latest.thumb && (
              <img
                src={d.latest.thumb}
                alt=""
                className="shimmer aspect-video w-full object-cover"
              />
            )}
            <div className="p-5">
              <h2
                id="latest"
                className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted"
              >
                Latest episode · {d.latest.label}
              </h2>
              <p className="mt-1 font-semibold">{d.latest.title}</p>
              <p className="text-sm text-ink-muted">
                {d.latest.guest}
                {d.latest.views !== null ? ` · ${d.latest.views} views` : ""}
              </p>
              <Link
                to={`/admin/episodes/${d.latest.id}/edit`}
                className="mt-3 inline-flex text-xs font-semibold text-brand hover:underline"
              >
                Edit episode
              </Link>
            </div>
          </section>
        )}
      </div>

      {/* Recent activity */}
      <section aria-labelledby="activity" className="rounded-lg border border-line bg-surface p-5">
        <div className="flex items-center justify-between">
          <h2 id="activity" className="text-sm font-semibold">
            Recent activity
          </h2>
          <Link to="/admin/audit" className="text-xs font-semibold text-brand hover:underline">
            Full audit log
          </Link>
        </div>
        <ul className="mt-3 divide-y divide-line">
          {d.activity.map((a, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: newest first, fixed list
            <li key={i} className="flex flex-wrap items-baseline gap-x-3 py-2.5 text-sm">
              <span className="w-28 shrink-0 text-ink-muted">{a.at}</span>
              <span className="font-medium">{a.text}</span>
              <span className="text-ink-muted">{a.who}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

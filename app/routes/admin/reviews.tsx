import { Star } from "lucide-react";
import { data, Form, Link, redirect, useNavigation, useSearchParams } from "react-router";
import { teamMemberContext } from "~/auth/session.server";
import { Empty, Page, PageHeader } from "~/components/admin/panel";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { getDb } from "~/db";
import { logAudit, requestIp } from "~/lib/audit.server";
import { cn } from "~/lib/utils";
import { decideReview, reviewCounts, reviewsForTeam } from "~/podcast/reviews.server";
import { episodeLabel } from "~/podcast/slug";
import type { Route } from "./+types/reviews";

export const meta = () => [{ title: "Reviews | Team" }];

const TABS = [
  { status: "pending", label: "To review" },
  { status: "approved", label: "Approved" },
  { status: "hidden", label: "Hidden" },
] as const;
type Status = (typeof TABS)[number]["status"];

const when = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Douala",
  }).format(new Date(iso));

export async function loader({ request }: Route.LoaderArgs) {
  const tab = new URL(request.url).searchParams.get("tab");
  const status: Status = tab === "approved" || tab === "hidden" ? tab : "pending";
  const db = getDb();
  const [counts, rows] = await Promise.all([reviewCounts(db), reviewsForTeam(db, status)]);
  return {
    status,
    counts,
    reviews: rows.map((r) => ({
      ...r,
      when: when(r.createdAt),
      episode: r.episodeNumber ? `${episodeLabel(r.episodeNumber)} · ${r.episodeTitle}` : null,
    })),
  };
}

export async function action({ request, context }: Route.ActionArgs) {
  const member = context.get(teamMemberContext);
  if (!member) throw redirect("/auth/sign-in");
  const form = await request.formData();
  const id = String(form.get("id") ?? "");
  const intent = String(form.get("intent") ?? "");
  const change =
    intent === "approve"
      ? { status: "approved" as const }
      : intent === "hide"
        ? { status: "hidden" as const }
        : intent === "feature"
          ? { featured: true }
          : intent === "unfeature"
            ? { featured: false }
            : null;
  if (!change) throw data(null, { status: 400 });
  const db = getDb();
  await decideReview(db, id, change, member.id);
  await logAudit(db, {
    actorType: "team",
    actorId: member.id,
    action: `review.${intent}`,
    targetType: "review",
    targetId: id,
    ip: requestIp(request),
  });
  return { ok: true };
}

export default function Reviews({ loaderData }: Route.ComponentProps) {
  const { status, counts, reviews } = loaderData;
  const busy = useNavigation().state !== "idle";
  const [params] = useSearchParams();

  return (
    <Page width="wide">
      <PageHeader
        title="Reviews"
        description="From guests (their private link) and listeners (episode pages). Nothing appears on the website until it's approved. Featured reviews move across the home page."
      />

      <nav
        aria-label="Review lists"
        className="-mx-1 flex gap-1 overflow-x-auto border-line border-b px-1"
      >
        {TABS.map((tab) => (
          <Link
            key={tab.status}
            to={tab.status === "pending" ? "/admin/reviews" : `/admin/reviews?tab=${tab.status}`}
            aria-current={status === tab.status ? "page" : undefined}
            className={cn(
              "-mb-px inline-flex shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-semibold transition-colors",
              status === tab.status
                ? "border-brand text-brand"
                : "border-transparent text-ink-muted hover:text-ink",
            )}
          >
            {tab.label}
            <span className="rounded-full bg-surface px-2 text-xs text-ink-muted ring-1 ring-line">
              {counts[tab.status]}
            </span>
          </Link>
        ))}
      </nav>

      {reviews.length === 0 ? (
        <Empty>{status === "pending" ? "Nothing waiting. All caught up." : "None here."}</Empty>
      ) : (
        <ul className="grid gap-4">
          {reviews.map((r) => (
            <li
              key={r.id}
              className="grid gap-3 rounded-lg border border-line bg-surface p-5 sm:p-6"
            >
              <div className="grid gap-1">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="inline-flex" role="img" aria-label={`${r.rating} out of 5`}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        aria-hidden="true"
                        className={cn(
                          "size-4",
                          n <= r.rating ? "fill-amber-400 text-amber-400" : "text-line",
                        )}
                      />
                    ))}
                  </span>
                  <span className="min-w-0 break-words font-semibold">{r.displayName}</span>
                  <Badge variant={r.source === "guest" ? "default" : "secondary"}>
                    {r.source === "guest" ? "Guest" : "Listener"}
                  </Badge>
                  {r.featured && <Badge variant="outline">Featured</Badge>}
                  <span className="ml-auto text-xs text-ink-muted">{r.when}</span>
                </div>
                {r.episode && <p className="text-xs text-ink-muted">{r.episode}</p>}
              </div>
              {r.body ? (
                <p className="whitespace-pre-wrap break-words leading-relaxed">{r.body}</p>
              ) : (
                <p className="text-sm text-ink-muted">Stars only, no written review.</p>
              )}
              {r.privateNote && (
                <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-900">
                  <span className="font-semibold">For the team only: </span>
                  {r.privateNote}
                </p>
              )}
              {r.source === "guest" && (
                <p className="text-xs text-ink-muted">
                  {r.showPhoto ? "Happy for their photo to be shown." : "Photo not shown."}
                  {r.guestId && (
                    <>
                      {" "}
                      <Link
                        to={`/admin/guests/${r.guestId}`}
                        className="font-semibold text-brand hover:underline"
                      >
                        Open guest
                      </Link>
                    </>
                  )}
                </p>
              )}
              <Form method="post" className="flex flex-wrap gap-2 border-line border-t pt-4">
                <input type="hidden" name="id" value={r.id} />
                <input type="hidden" name="tab" value={params.get("tab") ?? ""} />
                {status !== "approved" && (
                  <Button type="submit" name="intent" value="approve" size="sm" disabled={busy}>
                    Approve
                  </Button>
                )}
                {status === "approved" && r.body && (
                  <Button
                    type="submit"
                    name="intent"
                    value={r.featured ? "unfeature" : "feature"}
                    size="sm"
                    variant="outline"
                    disabled={busy}
                  >
                    {r.featured ? "Stop featuring" : "Feature on home page"}
                  </Button>
                )}
                {status !== "hidden" && (
                  <Button
                    type="submit"
                    name="intent"
                    value="hide"
                    size="sm"
                    variant="ghost"
                    disabled={busy}
                  >
                    Hide
                  </Button>
                )}
              </Form>
            </li>
          ))}
        </ul>
      )}
    </Page>
  );
}

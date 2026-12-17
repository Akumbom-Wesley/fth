import { MoreHorizontal } from "lucide-react";
import { useState } from "react";
import { data, Link, redirect, useFetcher, useSearchParams } from "react-router";
import { teamMemberContext } from "~/auth/session.server";
import { Page, PageHeader } from "~/components/admin/panel";
import { Button } from "~/components/ui/button";
import { getDb } from "~/db";
import { logAudit, requestIp } from "~/lib/audit.server";
import { cn } from "~/lib/utils";
import {
  COLUMNS,
  DECLINED_COLUMN,
  isStage,
  STAGE_NAME,
  STAGES,
  type Stage,
} from "~/podcast/pipeline";
import { boardGuests, deleteGuest, setStage } from "~/podcast/pipeline.server";
import type { Route } from "./+types/index";

export const meta = () => [{ title: "Guests | Team" }];

/** Status dot per column, as on a GitHub project board. Admin only (ADR 0008). */
const DOT: Record<string, string> = {
  "To ask": "bg-zinc-400",
  Asked: "bg-sky-500",
  Booked: "bg-violet-500",
  Done: "bg-emerald-500",
  Declined: "bg-rose-400",
};

const day = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(
    new Date(`${iso}T00:00:00Z`),
  );

export async function loader() {
  return { guests: await boardGuests(getDb()) };
}

export async function action({ request, context }: Route.ActionArgs) {
  const member = context.get(teamMemberContext);
  if (!member) throw redirect("/auth/sign-in");
  const form = await request.formData();
  const id = String(form.get("id") ?? "");
  const db = getDb();
  if (form.get("intent") === "delete") {
    const result = await deleteGuest(db, id);
    if (result.ok) {
      await logAudit(db, {
        actorType: "team",
        actorId: member.id,
        action: "guest.deleted",
        targetType: "guest",
        targetId: id,
        details: { name: result.name },
        ip: requestIp(request),
      });
    }
    return { ok: result.ok };
  }
  const stage = String(form.get("stage") ?? "");
  if (!isStage(stage)) throw data(null, { status: 400 });
  if (await setStage(db, id, stage, member.id)) {
    await logAudit(db, {
      actorType: "team",
      actorId: member.id,
      action: "guest.stage_changed",
      targetType: "guest",
      targetId: id,
      details: { stage },
      ip: requestIp(request),
    });
  }
  return { ok: true };
}

/**
 * The card menu floats above the board (fixed), so a short column or the
 * sideways scroll can never cut it off. It opens upwards when there is no
 * room below, and closes when the page scrolls.
 */
function placeMenu(e: React.SyntheticEvent<HTMLDetailsElement>) {
  const details = e.currentTarget;
  if (!details.open) return;
  const summary = details.querySelector("summary");
  const menu = details.querySelector("ul");
  if (!summary || !menu) return;
  const r = summary.getBoundingClientRect();
  const h = menu.offsetHeight;
  const below = window.innerHeight - r.bottom;
  menu.style.top = `${below < h + 8 ? Math.max(8, r.top - h - 4) : r.bottom + 4}px`;
  menu.style.left = `${Math.max(8, r.right - menu.offsetWidth)}px`;
  const close = () => details.removeAttribute("open");
  window.addEventListener("scroll", close, { once: true, capture: true });
  window.addEventListener("resize", close, { once: true });
}

type Card = Route.ComponentProps["loaderData"]["guests"][number];

/** One guest: photo, name, one detail line. The ⋯ menu moves it without dragging. */
function GuestCard({
  g,
  onMove,
  onDelete,
  showStage,
}: {
  g: Card;
  onMove: (id: string, stage: Stage) => void;
  onDelete: (id: string) => void;
  showStage: boolean;
}) {
  const detail =
    (g.status === "scheduled" || g.status === "accepted") && g.recordingDate
      ? `Records ${day(g.recordingDate)}`
      : g.status === "request_sent" && g.proposedDate
        ? `Proposed ${day(g.proposedDate)}`
        : [g.role, g.organisation].filter(Boolean).join(", ");
  return (
    <li
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", g.id);
        e.dataTransfer.effectAllowed = "move";
      }}
      className="group relative cursor-grab rounded-md border border-line bg-surface px-3 py-2.5 shadow-xs transition-shadow hover:shadow-sm active:cursor-grabbing"
    >
      <div className="flex items-start gap-2.5">
        {g.photo ? (
          <img src={g.photo} alt="" className="mt-0.5 size-6 shrink-0 rounded-full object-cover" />
        ) : (
          <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-surface-alt text-[11px] font-semibold text-ink-muted">
            {g.name.slice(0, 1)}
          </span>
        )}
        <div className="min-w-0 flex-1 pr-6">
          <Link
            to={`/admin/guests/${g.id}`}
            className="block truncate text-sm font-semibold hover:text-brand hover:underline"
          >
            {g.name}
          </Link>
          {detail && <p className="truncate text-xs text-ink-muted">{detail}</p>}
          {showStage && (
            <span className="mt-1.5 inline-block rounded bg-surface-alt px-1.5 py-0.5 text-[11px] font-medium text-ink-muted">
              {STAGE_NAME[g.status]}
            </span>
          )}
          {g.confirmedAt && (g.status === "accepted" || g.status === "scheduled") && (
            <p className="mt-1 text-xs font-medium text-emerald-700">Confirmed</p>
          )}
          {g.waiting > 0 && <p className="mt-1 text-xs font-medium text-sky-700">In send queue</p>}
        </div>
      </div>
      <details className="absolute top-1.5 right-1.5" onToggle={placeMenu}>
        <summary
          aria-label={`Move ${g.name}`}
          className="flex size-7 cursor-pointer list-none items-center justify-center rounded-md text-ink-muted opacity-70 hover:bg-surface-alt hover:opacity-100 [&::-webkit-details-marker]:hidden"
        >
          <MoreHorizontal className="size-4" aria-hidden="true" />
        </summary>
        <ul className="fixed z-50 w-44 rounded-md border border-line bg-surface p-1 text-sm shadow-lg">
          <li className="px-2 py-1 text-xs font-semibold text-ink-muted">Move to</li>
          {STAGES.filter((s) => s !== g.status).map((s) => (
            <li key={s}>
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.closest("details")?.removeAttribute("open");
                  onMove(g.id, s);
                }}
                className="w-full rounded px-2 py-1.5 text-left hover:bg-surface-alt"
              >
                {STAGE_NAME[s]}
              </button>
            </li>
          ))}
          {g.canDelete && (
            <li className="mt-1 border-line border-t pt-1">
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.closest("details")?.removeAttribute("open");
                  if (
                    window.confirm(
                      `Delete ${g.name}? Their details, history and messages are removed. This can't be undone.`,
                    )
                  ) {
                    onDelete(g.id);
                  }
                }}
                className="w-full rounded px-2 py-1.5 text-left text-destructive hover:bg-destructive/10"
              >
                Delete
              </button>
            </li>
          )}
        </ul>
      </details>
    </li>
  );
}

export default function GuestBoard({ loaderData }: Route.ComponentProps) {
  const fetcher = useFetcher();
  const [over, setOver] = useState<string | null>(null);

  // Show a move straight away, before the server answers.
  const pendingId = fetcher.formData?.get("id");
  const pendingStage = fetcher.formData?.get("stage");
  const pendingDelete = fetcher.formData?.get("intent") === "delete";
  const guests = loaderData.guests
    .filter((g) => !(pendingDelete && g.id === pendingId))
    .map((g) =>
      g.id === pendingId && typeof pendingStage === "string" && isStage(pendingStage)
        ? { ...g, status: pendingStage }
        : g,
    );
  const move = (id: string, stage: Stage) => fetcher.submit({ id, stage }, { method: "post" });
  const remove = (id: string) => fetcher.submit({ id, intent: "delete" }, { method: "post" });
  const [params] = useSearchParams();
  const showDeclined = params.get("declined") === "1";
  const declinedCount = guests.filter((g) => DECLINED_COLUMN.stages.includes(g.status)).length;
  const columns = showDeclined ? [...COLUMNS, DECLINED_COLUMN] : COLUMNS;

  return (
    <Page width="full">
      <PageHeader
        title="Guests"
        description="Drag a card to move it, or use its ⋯ menu. Open a guest for contact details, requests and their profile."
        actions={
          <>
            <Button asChild size="sm" variant="ghost">
              <Link
                to={showDeclined ? "/admin/guests" : "/admin/guests?declined=1"}
                preventScrollReset
              >
                {showDeclined ? "Hide declined" : `Show declined (${declinedCount})`}
              </Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link to="/admin/guests/bulk">Bulk requests</Link>
            </Button>
            <Button asChild size="sm">
              <Link to="/admin/guests/new">Add a prospect</Link>
            </Button>
          </>
        }
      />

      <div className="-mx-5 overflow-x-auto px-5 pb-3 sm:-mx-8 sm:px-8">
        <div className="flex min-h-[calc(100dvh-12rem)] snap-x gap-3">
          {columns.map((col) => {
            const cards = guests.filter((g) => col.stages.includes(g.status));
            return (
              <section
                key={col.title}
                aria-label={col.title}
                onDragOver={(e) => {
                  e.preventDefault();
                  setOver(col.title);
                }}
                onDragLeave={() => setOver((o) => (o === col.title ? null : o))}
                onDrop={(e) => {
                  e.preventDefault();
                  setOver(null);
                  const id = e.dataTransfer.getData("text/plain");
                  const g = guests.find((x) => x.id === id);
                  if (g && !col.stages.includes(g.status)) move(id, col.stages[0]);
                }}
                className={cn(
                  "flex w-[78vw] shrink-0 snap-start flex-col rounded-lg border bg-surface-alt transition-colors sm:w-64 xl:w-auto xl:min-w-0 xl:flex-1 xl:shrink",
                  over === col.title ? "border-brand bg-brand-tint/40" : "border-line",
                )}
              >
                <h2 className="flex min-w-0 items-center gap-2 px-3 pt-3 pb-2 text-sm font-semibold">
                  <span
                    className={cn("size-2.5 shrink-0 rounded-full", DOT[col.title])}
                    aria-hidden="true"
                  />
                  <span className="truncate">{col.title}</span>
                  <span className="ml-auto shrink-0 rounded-full bg-line/70 px-2 text-xs font-medium text-ink-muted">
                    {cards.length}
                  </span>
                </h2>
                <ul className="flex flex-1 flex-col gap-2 px-2 pb-2">
                  {cards.map((g) => (
                    <GuestCard
                      key={g.id}
                      g={g}
                      onMove={move}
                      onDelete={remove}
                      showStage={col.stages.length > 1}
                    />
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      </div>
    </Page>
  );
}

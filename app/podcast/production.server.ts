import { and, asc, desc, eq, gte, inArray, lte, sql } from "drizzle-orm";
import { type Db, schema } from "~/db";
import { mediaUrl } from "~/lib/media.server";
import { bamendaToday } from "./portal";
import {
  addDays,
  CHECKLIST_OFFSET,
  dueState,
  MILESTONE,
  MILESTONES,
  type Milestone,
  weekStartFor,
  weekState,
} from "./production";
import { episodeLabel } from "./slug";

/**
 * Production weeks (Sprint 8). A week is created the first time anyone
 * looks at it, so a new one "starts on its own" every Saturday.
 */

const nowIso = () => new Date().toISOString();

/** The week starting on this Saturday, created if needed. */
export async function weekFor(db: Db, weekStart: string) {
  const [found] = await db
    .select()
    .from(schema.productionWeeks)
    .where(eq(schema.productionWeeks.weekStart, weekStart))
    .limit(1);
  if (found) return found;
  // The guest recording this week, if one is already booked.
  const [guest] = await db
    .select({ id: schema.guests.id })
    .from(schema.guests)
    .where(
      and(
        gte(schema.guests.recordingDate, weekStart),
        lte(schema.guests.recordingDate, addDays(weekStart, 6)),
        inArray(schema.guests.status, ["accepted", "scheduled", "recorded", "released"]),
      ),
    )
    .orderBy(asc(schema.guests.recordingDate))
    .limit(1);
  await db
    .insert(schema.productionWeeks)
    .values({ id: crypto.randomUUID(), weekStart, guestId: guest?.id ?? null })
    .onConflictDoNothing();
  const [week] = await db
    .select()
    .from(schema.productionWeeks)
    .where(eq(schema.productionWeeks.weekStart, weekStart))
    .limit(1);
  if (!week) throw new Error("production week was not created");
  return week;
}

/** Everything the week page shows. */
export async function weekView(db: Db, weekStart: string) {
  const week = await weekFor(db, weekStart);
  const [ticks, items, itemTicks, guest, choices] = await Promise.all([
    db
      .select({
        milestone: schema.productionTicks.milestone,
        at: schema.productionTicks.doneAt,
        by: schema.teamMembers.name,
      })
      .from(schema.productionTicks)
      .leftJoin(schema.teamMembers, eq(schema.teamMembers.id, schema.productionTicks.doneBy))
      .where(eq(schema.productionTicks.weekId, week.id)),
    db.select().from(schema.checklistItems).orderBy(asc(schema.checklistItems.sort)),
    db
      .select({
        itemId: schema.checklistTicks.itemId,
        at: schema.checklistTicks.doneAt,
        by: schema.teamMembers.name,
      })
      .from(schema.checklistTicks)
      .leftJoin(schema.teamMembers, eq(schema.teamMembers.id, schema.checklistTicks.doneBy))
      .where(eq(schema.checklistTicks.weekId, week.id)),
    week.guestId ? guestBits(db, week.guestId) : Promise.resolve(null),
    db
      .select({ id: schema.guests.id, name: schema.guests.name })
      .from(schema.guests)
      .where(inArray(schema.guests.status, ["accepted", "scheduled", "recorded", "released"]))
      .orderBy(asc(schema.guests.name)),
  ]);
  const ticked = new Map(itemTicks.map((t) => [t.itemId, t]));
  return {
    week,
    guest,
    choices,
    ticks: Object.fromEntries(ticks.map((t) => [t.milestone, { at: t.at, by: t.by }])) as Partial<
      Record<Milestone, { at: string; by: string | null }>
    >,
    // Active items, plus removed ones that were ticked this week.
    checklist: items
      .filter((i) => i.active || ticked.has(i.id))
      .map((i) => ({ id: i.id, label: i.label, tick: ticked.get(i.id) ?? null })),
  };
}

async function guestBits(db: Db, guestId: string) {
  const [g] = await db
    .select({
      id: schema.guests.id,
      name: schema.guests.name,
      photoKey: schema.guests.photoKey,
      status: schema.guests.status,
      recordingDate: schema.guests.recordingDate,
      recordingTime: schema.guests.recordingTime,
      confirmedAt: schema.guests.confirmedAt,
    })
    .from(schema.guests)
    .where(eq(schema.guests.id, guestId))
    .limit(1);
  if (!g) return null;
  const [ep] = await db
    .select({
      id: schema.episodes.id,
      number: schema.episodes.number,
      title: schema.episodes.title,
      status: schema.episodes.status,
    })
    .from(schema.episodes)
    .where(eq(schema.episodes.guestId, guestId))
    .orderBy(desc(schema.episodes.number))
    .limit(1);
  return {
    ...g,
    photo: g.photoKey ? mediaUrl(g.photoKey) : null,
    episode: ep ? { ...ep, label: episodeLabel(ep.number) } : null,
  };
}

export async function setMilestone(
  db: Db,
  weekId: string,
  milestone: Milestone,
  done: boolean,
  memberId: string | null,
) {
  if (!done) {
    await db
      .delete(schema.productionTicks)
      .where(
        and(
          eq(schema.productionTicks.weekId, weekId),
          eq(schema.productionTicks.milestone, milestone),
        ),
      );
    return;
  }
  await db
    .insert(schema.productionTicks)
    .values({ weekId, milestone, doneBy: memberId, doneAt: nowIso() })
    .onConflictDoNothing();
}

export async function setChecklistItem(
  db: Db,
  weekId: string,
  itemId: string,
  done: boolean,
  memberId: string,
) {
  if (!done) {
    await db
      .delete(schema.checklistTicks)
      .where(
        and(eq(schema.checklistTicks.weekId, weekId), eq(schema.checklistTicks.itemId, itemId)),
      );
    return;
  }
  await db
    .insert(schema.checklistTicks)
    .values({ weekId, itemId, doneBy: memberId, doneAt: nowIso() })
    .onConflictDoNothing();
}

export async function setWeekDetails(
  db: Db,
  weekId: string,
  input: { guestId: string | null; notes: string },
) {
  await db.update(schema.productionWeeks).set(input).where(eq(schema.productionWeeks.id, weekId));
}

/**
 * Ticks a step by itself: "record" when a guest moves to Recorded,
 * "release" when their episode is published. Uses the week already
 * holding that guest, or the week of that day (taking the guest if the
 * week has none). Only for the last two weeks, so editing an old episode
 * never fills in old weeks.
 */
export async function autoTick(
  db: Db,
  milestone: Milestone,
  guestId: string,
  day = bamendaToday(),
) {
  const today = bamendaToday();
  if (day > today || day < addDays(today, -14)) return;
  const [held] = await db
    .select()
    .from(schema.productionWeeks)
    .where(
      and(
        eq(schema.productionWeeks.guestId, guestId),
        gte(schema.productionWeeks.weekStart, addDays(weekStartFor(day), -14)),
      ),
    )
    .orderBy(desc(schema.productionWeeks.weekStart))
    .limit(1);
  let week = held;
  if (!week) {
    week = await weekFor(db, weekStartFor(day));
    if (week.guestId && week.guestId !== guestId) return;
    if (!week.guestId) await setWeekDetails(db, week.id, { guestId, notes: week.notes });
  }
  await setMilestone(db, week.id, milestone, true, null);
}

/** Past and current weeks, newest first, with how far each got. */
export async function weekList(db: Db, limit = 30) {
  const weeks = await db
    .select({
      id: schema.productionWeeks.id,
      weekStart: schema.productionWeeks.weekStart,
      guest: schema.guests.name,
      ticks: sql<number>`(SELECT count(*) FROM production_ticks t WHERE t.week_id = ${schema.productionWeeks.id})`,
      checklistTicks: sql<number>`(SELECT count(*) FROM checklist_ticks c WHERE c.week_id = ${schema.productionWeeks.id})`,
    })
    .from(schema.productionWeeks)
    .leftJoin(schema.guests, eq(schema.guests.id, schema.productionWeeks.guestId))
    .orderBy(desc(schema.productionWeeks.weekStart))
    .limit(limit);
  const [items] = await db
    .select({ n: sql<number>`count(*)` })
    .from(schema.checklistItems)
    .where(eq(schema.checklistItems.active, true));
  return { weeks, activeItems: Number(items?.n ?? 0) };
}

// ---- The equipment list ---------------------------------------------------

export async function checklistItems(db: Db) {
  return db
    .select()
    .from(schema.checklistItems)
    .where(eq(schema.checklistItems.active, true))
    .orderBy(asc(schema.checklistItems.sort));
}

/**
 * Saves the list as typed, in order. Rows keep their id; new rows are
 * added; rows left out are retired (kept for past weeks).
 */
export async function saveChecklist(db: Db, rows: { id: string; label: string }[]) {
  const current = await checklistItems(db);
  const keep = new Set<string>();
  for (const [sort, r] of rows.entries()) {
    if (r.id && current.some((c) => c.id === r.id)) {
      keep.add(r.id);
      await db
        .update(schema.checklistItems)
        .set({ label: r.label, sort })
        .where(eq(schema.checklistItems.id, r.id));
    } else {
      await db
        .insert(schema.checklistItems)
        .values({ id: crypto.randomUUID(), label: r.label, sort });
    }
  }
  for (const c of current) {
    if (!keep.has(c.id)) {
      await db
        .update(schema.checklistItems)
        .set({ active: false })
        .where(eq(schema.checklistItems.id, c.id));
    }
  }
}

/** This week in five steps, for the Overview. */
export async function weekSummary(db: Db, today = bamendaToday()) {
  const start = weekStartFor(today);
  const v = await weekView(db, start);
  const ticked = v.checklist.filter((i) => i.tick).length;
  const checklistDone = v.checklist.length > 0 && ticked === v.checklist.length;
  const done = Object.fromEntries(MILESTONES.map((m) => [m, Boolean(v.ticks[m])]));
  return {
    start,
    guest: v.guest?.name ?? null,
    state: weekState(start, done, checklistDone, today),
    checklist: { ticked, total: v.checklist.length },
    steps: [
      {
        label: "Checklist",
        day: addDays(start, CHECKLIST_OFFSET),
        state: dueState(addDays(start, CHECKLIST_OFFSET), checklistDone, today),
      },
      ...MILESTONES.map((m) => ({
        label: MILESTONE[m].label,
        day: addDays(start, MILESTONE[m].offset),
        state: dueState(addDays(start, MILESTONE[m].offset), done[m] ?? false, today),
      })),
    ],
  };
}

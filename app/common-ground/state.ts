/**
 * Where a gathering is in its life, from the public's point of view.
 *
 *   draft / cancelled  not shown to the public
 *   upcoming           published, applications not open yet
 *   open               places left
 *   waitlist           places full, waitlist has room
 *   full               places and waitlist full
 *   closed             applications closed (or the gathering has started)
 */
export type GatheringState =
  | "draft"
  | "cancelled"
  | "upcoming"
  | "open"
  | "waitlist"
  | "full"
  | "closed";

export type StateInput = {
  status: "draft" | "published" | "cancelled";
  capacity: number;
  waitlistLimit: number;
  applicationsOpenAt: string;
  applicationsCloseAt: string;
  startsAt: string;
};

export type Counts = { seated: number; waitlisted: number };

export function gatheringState(g: StateInput, counts: Counts, now = new Date()): GatheringState {
  if (g.status === "draft") return "draft";
  if (g.status === "cancelled") return "cancelled";
  const t = now.getTime();
  if (t < Date.parse(g.applicationsOpenAt)) return "upcoming";
  if (t >= Date.parse(g.applicationsCloseAt) || t >= Date.parse(g.startsAt)) return "closed";
  if (counts.seated < g.capacity) return "open";
  if (counts.waitlisted < g.waitlistLimit) return "waitlist";
  return "full";
}

export function acceptsApplications(state: GatheringState): boolean {
  return state === "open" || state === "waitlist";
}

import { Badge } from "~/components/ui/badge";

export type AppStatusInput = {
  status: "seated" | "waitlisted" | "cancelled";
  confirmation: "requested" | "confirmed" | null;
  offerExpiresAt: string | null;
  endedReason: "cant_come" | "no_answer" | "offer_declined" | "offer_expired" | "team" | null;
  position?: number | null;
  offerEnds?: string | null;
};

const ENDED: Record<string, string> = {
  cant_come: "Can't come",
  no_answer: "Released, no answer",
  offer_declined: "Said no to offer",
  offer_expired: "Offer ended",
  team: "Cancelled by team",
};

/** One application's state in a short badge (Sprint 3 states). */
export function ApplicationStatus({ a }: { a: AppStatusInput }) {
  if (a.status === "seated") {
    if (a.confirmation === "confirmed") return <Badge>Confirmed</Badge>;
    if (a.confirmation === "requested") return <Badge variant="secondary">Asked to confirm</Badge>;
    return <Badge>Place</Badge>;
  }
  if (a.status === "waitlisted") {
    if (a.offerExpiresAt) {
      return (
        <Badge variant="secondary" className="whitespace-nowrap">
          Offered{a.offerEnds ? `, until ${a.offerEnds}` : ""}
        </Badge>
      );
    }
    return <Badge variant="secondary">Waitlist #{a.position ?? "?"}</Badge>;
  }
  return <Badge variant="outline">{ENDED[a.endedReason ?? "team"] ?? "Cancelled"}</Badge>;
}

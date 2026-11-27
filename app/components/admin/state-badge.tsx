import type { GatheringState } from "~/common-ground/state";
import { Badge } from "~/components/ui/badge";

const LABELS: Record<
  GatheringState,
  { text: string; variant: "default" | "secondary" | "outline" | "destructive" }
> = {
  draft: { text: "Draft", variant: "outline" },
  cancelled: { text: "Cancelled", variant: "destructive" },
  upcoming: { text: "Not open yet", variant: "secondary" },
  open: { text: "Open", variant: "default" },
  waitlist: { text: "Waitlist only", variant: "secondary" },
  full: { text: "Full", variant: "secondary" },
  closed: { text: "Closed", variant: "outline" },
};

export function StateBadge({ state }: { state: GatheringState }) {
  const l = LABELS[state];
  return <Badge variant={l.variant}>{l.text}</Badge>;
}

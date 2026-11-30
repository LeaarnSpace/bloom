import { adState, type Ad, type LocalDate } from "@bloom/core";
import { AD_STATE_LOOK } from "@/lib/ad-labels";
import { Badge } from "@/ui";

export function AdStateBadge({ ad, today }: { ad: Pick<Ad, "status" | "startsOn" | "endsOn">; today: LocalDate }) {
  const look = AD_STATE_LOOK[adState(ad, today)];
  return <Badge tone={look.tone}>{look.label}</Badge>;
}

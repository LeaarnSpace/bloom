import type { ActivitiesSeed } from "@/activities/components/useActivities";
import { WarmPage } from "@/events/designs/warm/Shell";
import { Browse } from "./Browse";
import { ProviderStrip } from "./ProviderStrip";

/** "Bloom Activity Discovery" (Figma 703:15813). */
export function WarmActivities({ seed }: { seed: ActivitiesSeed }) {
  return (
    <WarmPage events={false}>
      <Browse seed={seed} />
      <ProviderStrip />
    </WarmPage>
  );
}

import type { ActivitiesSeed } from "@/activities/components/useActivities";
import { CleanPage } from "@/events/designs/clean/Shell";
import { CleanBrowse } from "./Browse";

export function CleanActivities({ seed }: { seed: ActivitiesSeed }) {
  return (
    <CleanPage events={false}>
      <CleanBrowse seed={seed} />
    </CleanPage>
  );
}

import { platformToday, type CategorySlug } from "@bloom/core";
import { routes } from "@bloom/design-kit";
import { Tracker } from "@bloom/tracking/client";
import type { ActivitiesSeed } from "@/activities/components/useActivities";
import { loadActivities } from "@/activities/lib/catalogue";
import { buildListing, STEP } from "@/activities/lib/listing";
import { paramsFrom } from "@/activities/lib/params";
import type { EventsDesign } from "@/events/lib/design";
import { CleanActivities } from "./clean/Activities";
import { WarmActivities } from "./warm/Activities";

/** The activities page in a design, for every category or one. */
export async function ActivitiesPage({ design, category }: { design: EventsDesign; category?: CategorySlug }) {
  const today = platformToday();
  const path = routes.activities(category);
  const listing = buildListing(await loadActivities(today), paramsFrom(path, ""), today);
  // The browser loads the rest when it's asked for.
  const seed: ActivitiesSeed = { path, listing: { ...listing, items: listing.items.slice(0, STEP) } };
  return (
    <>
      {design === "warm" ? <WarmActivities seed={seed} /> : <CleanActivities seed={seed} />}
      {/* Clicks through to an activity, for the provider's own numbers. */}
      <Tracker />
    </>
  );
}

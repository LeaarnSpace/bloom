"use client";

import { useMemo, useSyncExternalStore } from "react";
import { subscribeToUrl, useToday } from "@/site/components/url-search";
import type { ActivityCard } from "@/activities/lib/card";
import { buildListing, STEP, type ActivityListing } from "@/activities/lib/listing";
import { href, paramsFrom } from "@/activities/lib/params";
import { catalogueUrl } from "@/activities/lib/paths";
import { createCatalogue, useCatalogue, useReveal, useShown } from "@/site/components/useCatalogue";

/** What the static page is built with: its own address's results, first ones only. */
export interface ActivitiesSeed {
  /** "/activities" or "/activities/stem". */
  path: string;
  listing: ActivityListing;
}

/**
 * The activities for the address as it is now. The page's own address shows
 * the server's first view; any other choice loads the activities once (a
 * cached file) and is worked out in the browser, in place (a press on a
 * listing control starts that load early). While they load,
 * the results shown stay as they were.
 */
export function useActivities(seed: ActivitiesSeed) {
  const url = useSyncExternalStore(
    subscribeToUrl,
    () => window.location.pathname + window.location.search,
    () => seed.path,
  );
  const params = useMemo(() => {
    const [path = "", search = ""] = url.split("?");
    return paramsFrom(path, search);
  }, [url]);
  const today = useToday(seed.listing.today);
  const key = href(params);
  const [count, showMore] = useReveal(STEP, key);

  const seedFits = key === seed.path && today === seed.listing.today;
  const all = useCatalogue(activitiesCatalogue, today, !seedFits || count > STEP);
  const fresh = useMemo(() => (all ? buildListing(all, params, today) : undefined), [all, params, today]);
  const listing = useShown(fresh, seed.listing, seedFits);

  const items = listing.items.slice(0, count);
  return {
    params,
    listing,
    /** The cards shown so far. */
    items,
    /** How many "Show more" would add (0: all shown). */
    left: Math.min(STEP, Math.max(0, listing.total - count)),
    showMore,
    /** Results for new choices are on their way. */
    busy: !fresh && (!seedFits || count > STEP),
  };
}

// Every activity, fetched once per page load and only when needed.
const activitiesCatalogue = createCatalogue<ActivityCard>("activities", catalogueUrl);

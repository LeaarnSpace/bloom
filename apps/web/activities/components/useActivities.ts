"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { LocalDate } from "@bloom/core";
import { subscribeToUrl, useToday } from "@/events/components/url-search";
import type { ActivityCard } from "@/activities/lib/card";
import { buildListing, STEP, type ActivityListing } from "@/activities/lib/listing";
import { href, paramsFrom } from "@/activities/lib/params";
import { catalogueUrl } from "@/activities/lib/paths";

/** What the static page is built with: its own address's results, first ones only. */
export interface ActivitiesSeed {
  /** "/activities" or "/activities/stem". */
  path: string;
  listing: ActivityListing;
}

/**
 * The activities for the address as it is now. The page's own address shows
 * the server's first view; any other choice loads the activities once (a
 * cached file) and is worked out in the browser, in place. While they load,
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
  const [reveal, setReveal] = useState({ key, count: STEP });
  const count = reveal.key === key ? reveal.count : STEP;

  const seedFits = key === seed.path && today === seed.listing.today;
  const all = useCatalogue(today, !seedFits || count > STEP);
  const fresh = useMemo(() => (all ? buildListing(all, params, today) : undefined), [all, params, today]);
  const last = useRef(seed.listing);
  const listing = fresh ?? (seedFits ? seed.listing : last.current);
  useEffect(() => {
    last.current = listing;
  });

  const items = listing.items.slice(0, count);
  return {
    params,
    listing,
    /** The cards shown so far. */
    items,
    /** How many "Show more" would add (0: all shown). */
    left: Math.min(STEP, Math.max(0, listing.total - count)),
    showMore: () => setReveal({ key, count: count + STEP }),
    /** Results for new choices are on their way. */
    busy: !fresh && (!seedFits || count > STEP),
  };
}

let catalogue: Promise<ActivityCard[]> | undefined;

function loadCatalogue(today: LocalDate): Promise<ActivityCard[]> {
  catalogue ??= fetch(catalogueUrl(today))
    .then((response) => {
      if (!response.ok) throw new Error(`Loading activities failed: ${response.status}`);
      return response.json() as Promise<ActivityCard[]>;
    })
    .catch((error: unknown) => {
      catalogue = undefined;
      throw error;
    });
  return catalogue;
}

function useCatalogue(today: LocalDate, needed: boolean): ActivityCard[] | undefined {
  const [all, setAll] = useState<ActivityCard[]>();
  useEffect(() => {
    if (!needed || all) return;
    let live = true;
    loadCatalogue(today).then(
      (loaded) => live && setAll(loaded),
      (error: unknown) => console.error(error),
    );
    return () => {
      live = false;
    };
  }, [needed, all, today]);
  return all;
}

import { unstable_cache } from "next/cache";
import {
  isListingOver,
  platformToday,
  type CategorySlug,
  type Listing,
  type LocalDate,
  type SearchResult,
} from "@bloom/core";
import { services } from "@/services";
import { ACTIVITIES_TAG, KEEP_SECONDS } from "./cache";
import type { ActivityCard } from "./card";
import { toActivityCard } from "./to-card";

// Past this many, ListingSearch is where a search engine plugs in.
const EVERY = 10_000;

/**
 * Every activity parents can see now: approved, not paused, from a provider on
 * the site, and not over. Loaded once and kept, so visitors don't each wake
 * the database.
 */
export const loadActivities: (today: LocalDate) => Promise<ActivityCard[]> = unstable_cache(
  async (today: LocalDate) => {
    const { items } = await services.listingSearch.search({ pageSize: EVERY });
    const current = items.filter((l) => !isListingOver(l, today));
    const providers = await services.providers.getPublicByIds(current.map((l) => l.providerId));
    return current.flatMap((l) => {
      const provider = providers.get(l.providerId);
      return (provider && toActivityCard(l, provider, today)) ?? [];
    });
  },
  ["activities-v3"],
  { tags: [ACTIVITIES_TAG], revalidate: KEEP_SECONDS },
);

/**
 * The categories with at least one activity to see: their home page cards
 * open. Kept on its own, so the home page reads a few slugs rather than the
 * whole catalogue.
 */
const openCategoriesOn: (today: LocalDate) => Promise<CategorySlug[]> = unstable_cache(
  async (today: LocalDate) => [...new Set((await loadActivities(today)).flatMap((a) => a.categories))],
  ["open-categories-v1"],
  { tags: [ACTIVITIES_TAG], revalidate: KEEP_SECONDS },
);

export function openCategories(): Promise<CategorySlug[]> {
  return openCategoriesOn(platformToday());
}

/** The live home page's search (newest first), kept like the catalogue so visits don't each query. */
export const searchNewest: (text?: string, city?: string) => Promise<SearchResult<Listing>> = unstable_cache(
  (text?: string, city?: string) => services.listingSearch.search({ text, city, sort: "newest" }),
  ["home-search-v1"],
  { tags: [ACTIVITIES_TAG], revalidate: KEEP_SECONDS },
);

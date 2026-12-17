import { unstable_cache } from "next/cache";
import { isListingOver, platformToday, type CategorySlug, type LocalDate } from "@bloom/core";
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
    const ids = [...new Set(current.map((l) => l.providerId))];
    const providers = new Map(
      await Promise.all(ids.map(async (id) => [id, await services.providers.getPublicById(id)] as const)),
    );
    return current.flatMap((l) => {
      const provider = providers.get(l.providerId);
      return (provider && toActivityCard(l, provider, today)) ?? [];
    });
  },
  ["activities-v3"],
  { tags: [ACTIVITIES_TAG], revalidate: KEEP_SECONDS },
);

/** The categories with at least one activity to see: their home page cards open. */
export async function openCategories(): Promise<CategorySlug[]> {
  return [...new Set((await loadActivities(platformToday())).flatMap((a) => a.categories))];
}

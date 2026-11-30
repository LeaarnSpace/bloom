import {
  eachLocalDate,
  emptyCounts,
  localDate,
  utcBounds,
  type ListingRepository,
  type ListingStatus,
  type PlatformDay,
  type PlatformOverview,
  type PlatformStats,
  type ProviderRepository,
  type ProviderStatus,
  type TrackedEvent,
} from "@bloom/core";

const PROVIDER_STATUSES: ProviderStatus[] = ["pending", "approved", "rejected"];
const LISTING_STATUSES: ListingStatus[] = ["draft", "pending", "approved", "rejected"];

export interface MemoryPlatformStatsSources {
  providers: ProviderRepository;
  listings: ListingRepository;
  // The same array the memory analytics sink appends to.
  events: TrackedEvent[];
}

// In memory there is nothing to aggregate in, so this reads the stores once per
// status and buckets in one pass. A database adapter does it with GROUP BY.
export function createMemoryPlatformStats({ providers, listings, events }: MemoryPlatformStatsSources): PlatformStats {
  return {
    async overview(range): Promise<PlatformOverview> {
      const [providerGroups, listingGroups] = await Promise.all([
        Promise.all(PROVIDER_STATUSES.map((s) => providers.listByStatus(s))),
        Promise.all(LISTING_STATUSES.map((s) => listings.listByStatus(s))),
      ]);

      const { start, end } = utcBounds(range);
      const startIso = start.toISOString();
      const endIso = end.toISOString();
      const inRange = (at: string) => at >= startIso && at < endIso;
      const days = new Map<string, PlatformDay>(
        eachLocalDate(range).map((date) => [date, { date, newProviders: 0, newListings: 0, events: emptyCounts() }]),
      );
      const dayOf = (at: string) => days.get(localDate(new Date(at), range.timeZone))!;

      const totals: PlatformOverview["totals"] = {
        newProviders: 0,
        newListings: 0,
        events: emptyCounts(),
        uniqueVisitors: 0,
      };
      for (const p of providerGroups.flat()) {
        if (!inRange(p.createdAt)) continue;
        totals.newProviders++;
        dayOf(p.createdAt).newProviders++;
      }
      for (const l of listingGroups.flat()) {
        if (!inRange(l.createdAt)) continue;
        totals.newListings++;
        dayOf(l.createdAt).newListings++;
      }
      const visitors = new Set<string>();
      for (const e of events) {
        if (!inRange(e.at)) continue;
        totals.events[e.name]++;
        dayOf(e.at).events[e.name]++;
        visitors.add(e.visitorId);
      }
      totals.uniqueVisitors = visitors.size;

      return {
        range,
        providersByStatus: Object.fromEntries(
          PROVIDER_STATUSES.map((s, i) => [s, providerGroups[i]!.length]),
        ) as PlatformOverview["providersByStatus"],
        listingsByStatus: Object.fromEntries(
          LISTING_STATUSES.map((s, i) => [s, listingGroups[i]!.length]),
        ) as PlatformOverview["listingsByStatus"],
        totals,
        daily: [...days.values()],
      };
    },
  };
}

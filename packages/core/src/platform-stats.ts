import type { EventCounts } from "./analytics";
import type { ListingStatus, ProviderStatus } from "./domain";
import type { LocalDate, LocalDateRange } from "./time";

// Platform-wide numbers for the back office. Read-only, and computed in one
// aggregate query per call (a SQL adapter groups by status and by local day),
// never one call per provider or listing.

export interface PlatformDay {
  date: LocalDate;
  // Providers whose account was created that day.
  newProviders: number;
  // Listings first submitted that day (edits don't count).
  newListings: number;
  events: EventCounts;
}

// Status counts are current totals; everything else covers `range` only.
// Days are calendar dates in range.timeZone (the platform's zone, Africa/Lagos).
export interface PlatformOverview {
  range: LocalDateRange;
  providersByStatus: Record<ProviderStatus, number>;
  listingsByStatus: Record<ListingStatus, number>;
  totals: {
    newProviders: number;
    newListings: number;
    events: EventCounts;
    // Distinct visitors across all events in the range.
    uniqueVisitors: number;
  };
  // One entry per day in the range, including days with no activity.
  daily: PlatformDay[];
}

export interface PlatformStats {
  overview(range: LocalDateRange): Promise<PlatformOverview>;
}

import type { LocalDate, LocalDateRange } from "./time";

// Every event a provider can be shown stats for. Add new names here first;
// the tracker, the ingest endpoint and the stats all key off this list.
export const EVENT_NAMES = [
  "listing_impression", // listing appeared in results / on the main page
  "listing_click", // clicked through to the listing
  "listing_view", // listing page opened
  "contact_click", // call / WhatsApp / email tapped
  "provider_page_view", // provider profile opened
] as const;

export type EventName = (typeof EVENT_NAMES)[number];

export function isEventName(value: unknown): value is EventName {
  return EVENT_NAMES.includes(value as EventName);
}

// What the browser sends. Never trusted for providerId when a listingId is present.
export interface ClientEvent {
  name: EventName;
  listingId?: string;
  providerId?: string;
}

// What gets stored, after the server has validated and enriched it.
export interface TrackedEvent {
  name: EventName;
  providerId: string;
  listingId?: string;
  visitorId: string;
  // UTC instant (ISO 8601 with "Z").
  at: string;
}

/** The listing and provider ids the client events name, each once, for one bulk lookup per kind. */
export function trackedIds(events: ClientEvent[]): { listingIds: string[]; providerIds: string[] } {
  const listingIds = new Set<string>();
  const providerIds = new Set<string>();
  for (const e of events) {
    if (e.listingId) listingIds.add(e.listingId);
    else if (e.providerId) providerIds.add(e.providerId);
  }
  return { listingIds: [...listingIds], providerIds: [...providerIds] };
}

/**
 * The client events worth keeping, with the owner looked up server-side (so a
 * client can't inflate another provider's stats): a listing event takes its
 * listing's provider, whatever providerId it sent; a provider event needs the
 * provider to exist. Events naming neither, or an unknown id, are dropped.
 */
export function toTrackedEvents(
  events: ClientEvent[],
  known: { listingOwners: ReadonlyMap<string, string>; providers: ReadonlySet<string> },
  visitorId: string,
  at: string,
): TrackedEvent[] {
  const tracked: TrackedEvent[] = [];
  for (const e of events) {
    if (e.listingId) {
      const providerId = known.listingOwners.get(e.listingId);
      if (providerId) tracked.push({ name: e.name, listingId: e.listingId, providerId, visitorId, at });
    } else if (e.providerId && known.providers.has(e.providerId)) {
      tracked.push({ name: e.name, providerId: e.providerId, visitorId, at });
    }
  }
  return tracked;
}

export type EventCounts = Record<EventName, number>;

// All dates are calendar dates in `range.timeZone` (the provider's zone).
export interface ProviderStatsSummary {
  providerId: string;
  range: LocalDateRange;
  totals: Record<EventName, { count: number; uniqueVisitors: number }>;
  byListing: { listingId: string; counts: EventCounts }[];
  // One entry per day in the range, including days with no activity.
  daily: { date: LocalDate; counts: EventCounts }[];
}

export function emptyCounts(): EventCounts {
  return Object.fromEntries(EVENT_NAMES.map((n) => [n, 0])) as EventCounts;
}

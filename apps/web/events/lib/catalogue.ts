import { unstable_cache } from "next/cache";
import type { BloomEvent, LocalDate } from "@bloom/core";
import { services } from "@/events/services";

// The upcoming events, loaded once and kept for up to 12 hours, so visitors
// browsing What's on don't each wake the database. The page sends them to the
// browser, which works out every date view and filter itself.
//
// The back office asks for a fresh copy when an event changes (see
// app/api/revalidate), so an approval shows straight away; the time limit is
// only a fallback.

export const EVENTS_CACHE_TAG = "events";
const KEEP_SECONDS = 12 * 60 * 60;

export const loadCatalogue: (today: LocalDate) => Promise<BloomEvent[]> = unstable_cache(
  async (today: LocalDate) => (await services().events.upcoming(today)).map(forBrowsing),
  ["events-catalogue-v1"],
  { tags: [EVENTS_CACHE_TAG], revalidate: KEEP_SECONDS },
);

// Only what cards and filters use goes to the browser: nothing private
// (the submitter's email, review notes) and none of the long text.
function forBrowsing(event: BloomEvent): BloomEvent {
  return {
    ...event,
    description: undefined,
    whatToBring: [],
    safetyPoints: [],
    arrivalNotes: undefined,
    attendanceNote: undefined,
    notes: undefined,
    reviewNote: undefined,
    submitterEmail: undefined,
    sourceUrl: undefined,
  };
}

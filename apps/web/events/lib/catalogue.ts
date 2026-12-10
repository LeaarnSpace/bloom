import { unstable_cache } from "next/cache";
import type { LocalDate } from "@bloom/core";
import { services } from "@/events/services";
import { toCardEvent, type CardEvent } from "./card-event";
import { EVENTS_TAG, KEEP_SECONDS } from "./cache";

// The upcoming events (card fields only), loaded once and kept, so visitors
// browsing What's on don't each wake the database. The listing page builds its
// first view from them on the server; the browser fetches them (from
// app/api/events/upcoming, a cached file) only for other views.
export const loadCatalogue: (today: LocalDate) => Promise<CardEvent[]> = unstable_cache(
  async (today: LocalDate) => (await services().events.upcoming(today)).map(toCardEvent),
  ["events-catalogue-v2"],
  { tags: [EVENTS_TAG], revalidate: KEEP_SECONDS },
);

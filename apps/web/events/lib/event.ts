import { unstable_cache } from "next/cache";
import { cache } from "react";
import { addDays, type BloomEvent, type LocalDate } from "@bloom/core";
import { services } from "@/events/services";
import { EVENTS_TAG, KEEP_SECONDS } from "./cache";
import { searchCards, type CardEvent, type CardOccurrence } from "./card-event";
import { loadCatalogue } from "./catalogue";
import { lagosToday } from "./listing";

const DATES_SHOWN = 4;
const SIMILAR_SHOWN = 3;

export interface EventPage {
  event: BloomEvent;
  /** The next few days it happens (the page shows ?date= among them in the browser, see useChosenDate). */
  dates: LocalDate[];
  similar: CardOccurrence[];
  /** The Lagos day the page was built on. */
  today: LocalDate;
}

const eventBySlug = unstable_cache(
  (slug: string, today: LocalDate) => services().events.getBySlug(slug, today, DATES_SHOWN),
  ["event-by-slug-v1"],
  { tags: [EVENTS_TAG], revalidate: KEEP_SECONDS },
);

/** An event and its next dates; undefined when it's unknown, removed, or has no dates left. */
export async function findEvent(slug: string, today = lagosToday()) {
  const found = await eventBySlug(slug, today);
  return found?.dates.length ? found : undefined;
}

/**
 * null when the event is unknown, removed, or has no dates left. Cached for
 * the request, so the page and its metadata share one load.
 */
export const loadEventPage = cache(async function loadEventPage(slug: string): Promise<EventPage | null> {
  const today = lagosToday();
  const found = await findEvent(slug, today);
  if (!found) return null;
  return { event: found.event, dates: found.dates, similar: await similarTo(found.event, today), today };
});

/** Other events this week, the same kind first. */
export async function similarTo(event: CardEvent | undefined, today = lagosToday()): Promise<CardOccurrence[]> {
  const { occurrences } = searchCards(await loadCatalogue(today), { from: today, to: addDays(today, 6), limit: 40 });
  const seen = new Set(event ? [event.id] : []);
  const unique = occurrences.filter((o) => !seen.has(o.event.id) && seen.add(o.event.id));
  const score = (o: CardOccurrence) =>
    event ? Number(o.event.genre === event.genre) * 2 + Number(o.event.state === event.state) : 0;
  return unique
    .map((o, i) => ({ o, i, s: score(o) }))
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .slice(0, SIMILAR_SHOWN)
    .map(({ o }) => o);
}

import { cache } from "react";
import { addDays, searchEvents, type BloomEvent, type EventOccurrence, type LocalDate } from "@bloom/core";
import { services } from "@/events/services";
import { loadCatalogue } from "./catalogue";
import { isLocalDate } from "./dates";
import { lagosToday } from "./listing";

const DATES_SHOWN = 4;
const SIMILAR_SHOWN = 3;

export interface EventPage {
  event: BloomEvent;
  /** The day being looked at (from ?date=, else the next one). */
  date: LocalDate;
  /** The next few days it happens. */
  dates: LocalDate[];
  similar: EventOccurrence[];
}

/**
 * null when the event is unknown, removed, or has no dates left. Cached for
 * the request, so the page and its metadata share one load.
 */
export const loadEventPage = cache(async function loadEventPage(
  slug: string,
  requested: string | undefined,
  today = lagosToday(),
): Promise<EventPage | null> {
  const found = await services().events.getBySlug(slug, today, DATES_SHOWN);
  if (!found || found.dates.length === 0) return null;
  const { event, dates } = found;
  const date = isLocalDate(requested) && dates.includes(requested) ? requested : dates[0]!;
  return { event, date, dates, similar: await similarTo(event, today) };
});

/** Other events this week, the same kind first. */
export async function similarTo(event: BloomEvent | undefined, today = lagosToday()): Promise<EventOccurrence[]> {
  const { occurrences } = searchEvents(await loadCatalogue(today), { from: today, to: addDays(today, 6), limit: 40 });
  const seen = new Set(event ? [event.id] : []);
  const unique = occurrences.filter((o) => !seen.has(o.event.id) && seen.add(o.event.id));
  const score = (o: EventOccurrence) =>
    event ? Number(o.event.genre === event.genre) * 2 + Number(o.event.state === event.state) : 0;
  return unique
    .map((o, i) => ({ o, i, s: score(o) }))
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .slice(0, SIMILAR_SHOWN)
    .map(({ o }) => o);
}

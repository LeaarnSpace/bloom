import { AGE_BANDS } from "./catalog";
import {
  datesBetween,
  eventPrices,
  type BloomEvent,
  type EventOccurrence,
  type EventQuery,
  type EventSearchResult,
} from "./events";
import type { LocalDate } from "./time";

// EventRepository.search, over events already in memory (the What's on page
// loads the upcoming events once and filters them in the browser). Matches
// the Postgres search: same filters, same order. Only pass approved events.

/** 1 = Monday … 7 = Sunday. */
const isoWeekday = (date: LocalDate) => new Date(`${date}T00:00:00Z`).getUTCDay() || 7;

// Conditions on the event itself (not on which day it happens).
export function eventMatches(event: BloomEvent, q: Omit<EventQuery, "from" | "to">): boolean {
  const text = q.text?.trim().toLowerCase();
  if (text) {
    const fields = [event.title, event.organiserName, event.summary, event.area, event.venueName, event.venueAddress];
    if (!fields.some((f) => f?.toLowerCase().includes(text))) return false;
  }

  // An event suits a band when their age ranges overlap.
  const bands = AGE_BANDS.filter((b) => q.ageBands?.includes(b.id));
  if (bands.length && !bands.some((b) => event.ageMin <= b.max && event.ageMax >= b.min)) return false;

  if (q.genres?.length && !(event.genre && q.genres.includes(event.genre))) return false;
  if (q.categories?.length && !(event.category && q.categories.includes(event.category))) return false;
  if (q.types?.length && !q.types.includes(event.type)) return false;

  // Places add up: any chosen area, anywhere in a chosen state, or online.
  const anyPlace = !!(q.areas?.length || q.states?.length || q.online);
  if (anyPlace) {
    const inArea = !!event.area && !!q.areas?.includes(event.area);
    const inState = !!event.state && !!q.states?.includes(event.state);
    if (!inArea && !inState && !(q.online && event.online)) return false;
  }

  // A tiered event matches when any of its prices is in the range.
  if (q.priceMin !== undefined || q.priceMax !== undefined) {
    const inRange = (p: number) => p >= (q.priceMin ?? 0) && (q.priceMax === undefined || p <= q.priceMax);
    if (!eventPrices(event).some(inRange)) return false;
  }
  if (q.tier && event.tier !== q.tier) return false;
  return true;
}

/** Every matching occurrence in the range, sorted (limit and offset apply after). */
export function searchEvents(events: BloomEvent[], q: EventQuery): EventSearchResult {
  const occurrences: EventOccurrence[] = [];
  for (const event of events) {
    if (!eventMatches(event, q)) continue;
    for (const date of datesBetween(event, q.from, q.to)) {
      if (!q.weekdays?.length || q.weekdays.includes(isoWeekday(date))) occurrences.push({ event, date });
    }
  }

  const byDate = (a: EventOccurrence, b: EventOccurrence) => compare(a.date, b.date);
  const byPrice = (a: EventOccurrence, b: EventOccurrence) => a.event.price - b.event.price;
  const first =
    q.sort === "price_asc"
      ? (a: EventOccurrence, b: EventOccurrence) => byPrice(a, b) || byDate(a, b)
      : q.sort === "price_desc"
        ? (a: EventOccurrence, b: EventOccurrence) => byPrice(b, a) || byDate(a, b)
        : byDate;
  occurrences.sort(
    (a, b) => first(a, b) || compare(a.event.startTime, b.event.startTime) || Number(a.event.id) - Number(b.event.id),
  );

  const offset = q.offset ?? 0;
  const end = q.limit === undefined ? undefined : offset + q.limit;
  return { occurrences: occurrences.slice(offset, end), total: occurrences.length };
}

/** The days in the range with at least one matching event, in order. */
export function daysWithEvents(events: BloomEvent[], q: EventQuery): LocalDate[] {
  const { occurrences } = searchEvents(events, { ...q, limit: undefined, offset: 0 });
  return [...new Set(occurrences.map((o) => o.date))].sort();
}

const compare = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

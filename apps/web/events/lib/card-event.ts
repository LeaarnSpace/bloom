import { daysWithEvents, searchEvents, type BloomEvent, type EventQuery, type LocalDate } from "@bloom/core";

// What the browser gets of an event for cards, filters and search: nothing
// private (the submitter's email, review notes) and none of the page-only text.
const CARD_FIELDS = [
  "id",
  "slug",
  "title",
  "organiserName",
  "summary",
  "type",
  "tier",
  "genre",
  "category",
  "ageMin",
  "ageMax",
  "online",
  "state",
  "area",
  "venueName",
  "venueAddress",
  "price",
  "originalPrice",
  "priceTiers",
  "slotsLeft",
  "imageUrl",
  "imageCardCrop",
  "startDate",
  "startTime",
  "endTime",
  "timeZone",
  "repeats",
  "repeatUntil",
  "days",
] as const satisfies readonly (keyof BloomEvent)[];

export type CardEvent = Pick<BloomEvent, (typeof CARD_FIELDS)[number]>;

/** One event on one day, as cards show it. */
export interface CardOccurrence {
  event: CardEvent;
  date: LocalDate;
}

export function toCardEvent(event: BloomEvent): CardEvent {
  const card: Partial<Record<keyof CardEvent, unknown>> = {};
  for (const key of CARD_FIELDS) if (event[key] !== undefined) card[key] = event[key];
  return card as CardEvent;
}

// Core's in-memory search only reads card fields, so it runs on card events as they are.
export const searchCards = (events: CardEvent[], query: EventQuery) =>
  searchEvents(events as BloomEvent[], query) as { occurrences: CardOccurrence[]; total: number };

export const daysWithCards = (events: CardEvent[], query: EventQuery) => daysWithEvents(events as BloomEvent[], query);

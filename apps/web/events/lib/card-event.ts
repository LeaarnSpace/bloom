import {
  daysWithEvents,
  searchEvents,
  toEventCard,
  type BloomEvent,
  type EventCard,
  type EventQuery,
  type LocalDate,
} from "@bloom/core";

// What the browser gets of an event for cards, filters and search: core's
// card fields (nothing private, none of the page-only text).
export type CardEvent = EventCard;

/** One event on one day, as cards show it. */
export interface CardOccurrence {
  event: CardEvent;
  date: LocalDate;
}

export const toCardEvent: (event: BloomEvent) => CardEvent = toEventCard;

// Core's in-memory search only reads card fields, so it runs on card events as they are.
export const searchCards = (events: CardEvent[], query: EventQuery) =>
  searchEvents(events as BloomEvent[], query) as { occurrences: CardOccurrence[]; total: number };

export const daysWithCards = (events: CardEvent[], query: EventQuery) => daysWithEvents(events as BloomEvent[], query);

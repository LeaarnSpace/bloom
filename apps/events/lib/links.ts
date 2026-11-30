import type { EventOccurrence } from "@bloom/core";

/** An event's page, opened on the day the card was for. */
export const eventHref = ({ event, date }: EventOccurrence) => `/${event.slug}?date=${date}`;

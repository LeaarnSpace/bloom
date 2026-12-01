import type { EventOccurrence } from "@bloom/core";
import { withBase } from "@/events/lib/paths";

/** An event's page, opened on the day the card was for. */
export const eventHref = ({ event, date }: EventOccurrence) => withBase(`/${event.slug}?date=${date}`);

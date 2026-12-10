import type { LocalDate } from "@bloom/core";
import { withBase } from "@/events/lib/paths";

/** An event's page, opened on the day the card was for. */
export const eventHref = ({ event, date }: { event: { slug: string }; date: LocalDate }) =>
  withBase(`/${event.slug}?date=${date}`);

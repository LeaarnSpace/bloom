import type { LocalDate } from "@bloom/core";
import type { CardEvent } from "./card-event";
import { runLabel, shortDate, timeRange, weekdayLong } from "./dates";
import { frequencyPill, placeLabel, priceSummary } from "./format";
import type { ShareDetails } from "@/site/lib/share";
import { withBase } from "./paths";

// What a shared event says: always the dates, then the location, then the
// price (see site/lib/share.ts). Used by the share panel, the emails it
// writes, and the preview picture that chat apps show for the link.

/**
 * The preview picture's address. `version` changes with the event, so apps
 * that keep pictures by address fetch the new one.
 */
export const shareImageUrl = (slug: string, version: string) =>
  withBase(`/share/${slug}?v=${Date.parse(version).toString(36)}`);

type Schedule = Pick<CardEvent, "repeats" | "startDate" | "repeatUntil" | "days">;

/** All of an event's dates in a few words: "12 Dec – 3 Jan", "Every Saturday", "Sat 19 Dec". */
export function allDates(event: Schedule): string {
  if (event.repeats === "weekly") return `Every ${weekdayLong(event.startDate)}`;
  if (event.repeats === "daily") return runLabel(event) ?? frequencyPill(event);
  return shortDate(event.startDate);
}

/** The three details, for one day ("Sat 19 Dec, 9:00 – 10:30am") or, without a date, the whole event. */
export function shareDetails(event: CardEvent, date?: LocalDate): ShareDetails {
  return {
    dates: date ? `${shortDate(date)}, ${timeRange(event.startTime, event.endTime)}` : allDates(event),
    place: placeLabel(event),
    price: priceSummary(event),
  };
}

import {
  EVENT_STATUSES,
  daySetOf,
  formatNaira,
  hasEnded,
  type BloomEvent,
  type EventSource,
  type EventStatus,
  type LocalDate,
} from "@bloom/core";
import { formatLocalDay } from "./format";
import { STATUS_LABELS } from "./review";

export const EVENT_STATUS_LABELS: Record<EventStatus, string> = STATUS_LABELS;

export const EVENT_SOURCE_LABELS: Record<EventSource, string> = {
  organiser: "Organiser form",
  backoffice: "Back office",
  import: "Spreadsheet import",
  scrape: "Found online",
};

export function parseEventStatus(value: unknown): EventStatus | undefined {
  return EVENT_STATUSES.find((s) => s === value);
}

// The events list's tabs: each status shows only events still to happen;
// "Past" holds every event whose last day has gone (whatever its status), so
// the queue and counts are about what's current but nothing is lost.
export type EventView = EventStatus | "past" | "all";
export const EVENT_VIEW_TABS: EventView[] = [...EVENT_STATUSES, "past", "all"];
export const EVENT_VIEW_LABELS: Record<EventView, string> = { ...EVENT_STATUS_LABELS, past: "Past", all: "All" };

export function parseEventView(value: unknown): EventView | undefined {
  return EVENT_VIEW_TABS.find((v) => v === value);
}

/** Events still to happen, and those whose last day has gone (core hasEnded). */
export function splitPast<T extends BloomEvent>(events: T[], today: LocalDate): { current: T[]; past: T[] } {
  const current: T[] = [];
  const past: T[] = [];
  for (const e of events) (hasEnded(e, today) ? past : current).push(e);
  return { current, past };
}

/** "₦5,000", or "Free" for 0. */
export const formatEventPrice = (amount: number) => (amount === 0 ? "Free" : formatNaira(amount));

/** "₦5,000 (usually ₦6,000)"; per who, when it isn't a child. */
export function formatPrice(p: { price: number; originalPrice?: number; per?: string }): string {
  const usual = p.originalPrice ? ` (usually ${formatEventPrice(p.originalPrice)})` : "";
  const per = p.per && p.price > 0 ? ` per ${p.per}` : "";
  return `${formatEventPrice(p.price)}${per}${usual}`;
}

/** The events list's price: the one price, or "From ₦5,000" for tiers. */
export const formatPriceShort = (event: { price: number; priceTiers?: unknown[] }) =>
  event.priceTiers?.length ? `From ${formatEventPrice(event.price)}` : formatEventPrice(event.price);

/** "9:00–10:30" (24-hour, as staff type it). */
export const timeSpan = (start: string, end: string) => `${start}–${end}`;

/** How it repeats, after the first date: ", every week until 3 Jan", ", weekdays until 31 Dec", or "". */
export function repeatLabel(event: Pick<BloomEvent, "repeats" | "repeatUntil" | "days">): string {
  const until = event.repeatUntil ? ` until ${formatLocalDay(event.repeatUntil)}` : "";
  if (event.repeats === "weekly") return `, every week${until}`;
  if (event.repeats !== "daily") return "";
  const set = daySetOf(event.days);
  return `, ${set === "weekdays" ? "weekdays" : set === "weekends" ? "weekends" : "every day"}${until}`;
}

/** The events list's date: "12 Dec", "Weekly from 12 Dec", "Daily 12 Dec – 3 Jan". */
export function whenLabel(event: Pick<BloomEvent, "startDate" | "repeats" | "repeatUntil">): string {
  if (event.repeats === "weekly") return `Weekly from ${formatLocalDay(event.startDate)}`;
  if (event.repeats === "daily" && event.repeatUntil)
    return `Daily ${formatLocalDay(event.startDate)} – ${formatLocalDay(event.repeatUntil)}`;
  return formatLocalDay(event.startDate);
}

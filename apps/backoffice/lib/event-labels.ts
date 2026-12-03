import { daySetOf, type BloomEvent, type EventSource, type EventStatus } from "@bloom/core";
import { formatLocalDay } from "./format";

export const EVENT_STATUS_TABS: EventStatus[] = ["pending", "approved", "rejected", "removed"];

export const EVENT_STATUS_LABELS: Record<EventStatus, string> = {
  pending: "Pending",
  approved: "Approved",
  rejected: "Rejected",
  removed: "Removed",
};

export const EVENT_SOURCE_LABELS: Record<EventSource, string> = {
  organiser: "Organiser form",
  backoffice: "Back office",
  import: "Spreadsheet import",
  scrape: "Found online",
};

export function parseEventStatus(value: unknown): EventStatus | undefined {
  return EVENT_STATUS_TABS.find((s) => s === value);
}

const naira = new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 });
export const formatNaira = (amount: number) => (amount === 0 ? "Free" : naira.format(amount));

/** "₦5,000 (usually ₦6,000)"; per who, when it isn't a child. */
export function formatPrice(p: { price: number; originalPrice?: number; per?: string }): string {
  const usual = p.originalPrice ? ` (usually ${formatNaira(p.originalPrice)})` : "";
  const per = p.per && p.price > 0 ? ` per ${p.per}` : "";
  return `${formatNaira(p.price)}${per}${usual}`;
}

/** The events list's price: the one price, or "From ₦5,000" for tiers. */
export const formatPriceShort = (event: { price: number; priceTiers?: unknown[] }) =>
  event.priceTiers?.length ? `From ${formatNaira(event.price)}` : formatNaira(event.price);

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

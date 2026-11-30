import type { EventSource, EventStatus } from "@bloom/core";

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

/** "9:00–10:30" (24-hour, as staff type it). */
export const timeSpan = (start: string, end: string) => `${start}–${end}`;

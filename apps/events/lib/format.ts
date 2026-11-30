import type { BloomEvent, EventType } from "@bloom/core";

const naira = new Intl.NumberFormat("en-NG", { maximumFractionDigits: 0 });

/** "₦3,500", or "Free". */
export const price = (amount: number) => (amount === 0 ? "Free" : `₦${naira.format(amount)}`);

export const TYPE_PILLS: Record<EventType, string> = {
  weekly: "Weekly",
  open_day: "Open day",
  family: "Family",
  one_off: "One-off",
};

/** "Gbagada, Lagos", "Online", or the state alone. */
export function placeLabel(event: BloomEvent): string {
  if (event.online) return "Online";
  return [event.area, event.state].filter(Boolean).join(", ") || event.venueName || "";
}

export function fullAddress(event: BloomEvent): string {
  return event.venueAddress ?? [event.venueName, event.area, event.state].filter(Boolean).join(", ");
}

/** Google Maps search for an address (until a maps provider is chosen). */
export const mapsUrl = (address: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;

/** Percentage off the usual price, when there is one. */
export function discount(event: BloomEvent): { percent: number; saving: number } | undefined {
  if (!event.originalPrice || event.originalPrice <= event.price) return undefined;
  const saving = event.originalPrice - event.price;
  return { percent: Math.round((saving / event.originalPrice) * 100), saving };
}

/** Two-letter initials for the organiser avatar: "Bluewave Swim School" → "BS". */
export function initials(name: string): string {
  const words = name.split(/\s+/).filter((w) => /^[A-Za-z]/.test(w));
  return ((words[0]?.[0] ?? "") + (words.at(-1)?.[0] ?? "")).toUpperCase();
}

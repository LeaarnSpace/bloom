import {
  EVENT_FREQUENCY_LABELS,
  EVENT_PRICE_PER_DEFAULT,
  eventFrequency,
  eventPrices,
  formatNaira,
  type BloomEvent,
  type EventPriceTier,
} from "@bloom/core";

/** "₦3,500", or "Free". */
export const price = (amount: number) => (amount === 0 ? "Free" : formatNaira(amount));

/**
 * An event's price in a line: "₦3,500" or "Free"; with tiers, "From ₦5,000",
 * or "Free – ₦15,000" when one tier is free.
 */
export function priceSummary(event: Pick<BloomEvent, "price" | "priceTiers">): string {
  const prices = eventPrices(event);
  if (prices.length < 2) return price(event.price);
  const low = Math.min(...prices);
  return low === 0 ? `Free – ${price(Math.max(...prices))}` : `From ${price(low)}`;
}

/** "per child", "per family"…; nothing for a free tier. */
export const perLabel = (tier: Pick<EventPriceTier, "price" | "per">) =>
  tier.price === 0 ? "" : `per ${tier.per ?? EVENT_PRICE_PER_DEFAULT}`;

/** The card and page pill: how often it happens, from its dates ("Weekly", "Weekends"…). */
export const frequencyPill = (event: Pick<BloomEvent, "repeats" | "days">) =>
  EVENT_FREQUENCY_LABELS[eventFrequency(event)];

/** "Gbagada, Lagos", "Online", or the state alone. */
export function placeLabel(event: Pick<BloomEvent, "online" | "area" | "state" | "venueName">): string {
  if (event.online) return "Online";
  return [event.area, event.state].filter(Boolean).join(", ") || event.venueName || "";
}

export function fullAddress(event: BloomEvent): string {
  return event.venueAddress ?? [event.venueName, event.area, event.state].filter(Boolean).join(", ");
}

/** Google Maps search for an address (until a maps provider is chosen). */
export const mapsUrl = (address: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;

/** Percentage off the usual price, when there is one (an event's, or one tier's). */
export function discount(
  event: Pick<BloomEvent, "price" | "originalPrice">,
): { percent: number; saving: number } | undefined {
  if (!event.originalPrice || event.originalPrice <= event.price) return undefined;
  const saving = event.originalPrice - event.price;
  return { percent: Math.round((saving / event.originalPrice) * 100), saving };
}

/** Two-letter initials for the organiser avatar: "Bluewave Swim School" → "BS". */
export function initials(name: string): string {
  const words = name.split(/\s+/).filter((w) => /^[A-Za-z]/.test(w));
  return ((words[0]?.[0] ?? "") + (words.at(-1)?.[0] ?? "")).toUpperCase();
}

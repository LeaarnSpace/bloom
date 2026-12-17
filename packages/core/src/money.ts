// Naira amounts, the one way every app writes and reads them. Bloom prices are
// whole naira (never kobo).

import type { Money } from "./domain";

const NAIRA = new Intl.NumberFormat("en-NG", { maximumFractionDigits: 0 });

/** 7500 → "₦7,500". */
export function formatNaira(amount: number): string {
  return `₦${NAIRA.format(amount)}`;
}

/** What a listing with no price shows. */
export const PRICE_ON_REQUEST = "Price on request";

/** A price as "₦7,500", or emptyText ("Price on request", "Free / not set") when there is none. */
export function formatPrice(price: Money | undefined, emptyText: string): string {
  return price ? formatNaira(price.amount) : emptyText;
}

/** 12500 → "12,500": counts read the same in every app. */
export const formatCount = (n: number): string => n.toLocaleString("en-NG");

/**
 * Whole naira as a person types it: "7,500", "₦7500", "7 500". Blank gives
 * undefined (no amount); anything that isn't a whole number gives null.
 */
export function parseNaira(raw: string): number | undefined | null {
  const digits = raw.replace(/[₦,\s]/g, "");
  if (!digits) return undefined;
  return /^\d+$/.test(digits) ? Number(digits) : null;
}

import { formatNaira, type Money } from "@bloom/core";

/** "₦7,500", or "Price on request" when a listing has no price. */
export function formatMoney(price: Money | undefined): string {
  return price ? formatNaira(price.amount) : "Price on request";
}

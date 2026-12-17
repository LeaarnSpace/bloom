import type { EventPriceTier } from "@bloom/core";
import { discount, perLabel, price } from "../lib/format";
import a11y from "@bloom/designs/a11y.module.css";
import s from "./PriceTiers.module.css";

// A tiered event's prices on its page, in both designs (same words; each
// design sets the colours through its own tokens). Cheapest first. A tier's
// Bloom discount shows its usual price struck through and the percentage off.
export function PriceTiers({ tiers, className }: { tiers: EventPriceTier[]; className?: string }) {
  const sorted = [...tiers].sort((a, b) => a.price - b.price);
  return (
    <ul className={[s.list, className].filter(Boolean).join(" ")} aria-label="Prices">
      {sorted.map((tier) => {
        const off = discount(tier);
        return (
          <li key={tier.name} className={s.tier}>
            <span className={s.name}>{tier.name}</span>
            <span className={s.amount}>
              {off && (
                <s className={s.was}>
                  <span className={a11y.visuallyHidden}>usually </span>
                  {price(tier.originalPrice!)}
                </s>
              )}
              <strong>{price(tier.price)}</strong>
              {perLabel(tier) && <span className={s.per}>{perLabel(tier)}</span>}
              {off && <span className={s.off}>{off.percent}% OFF</span>}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

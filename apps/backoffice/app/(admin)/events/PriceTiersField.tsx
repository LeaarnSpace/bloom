"use client";

import { EVENT_PRICE_PER_DEFAULT, EVENT_PRICE_TIERS_MAX, type EventPriceTier } from "@bloom/core";
import { useState } from "react";
import { Button, TextField } from "@/ui";
import s from "./events.module.css";

/** One row as typed (strings), so half-filled rows survive a failed save. */
export interface TierRow {
  name: string;
  price: string;
  originalPrice: string;
  per: string;
}

const blank = (): TierRow => ({ name: "", price: "", originalPrice: "", per: "" });

/** Rows for the form: from what was typed (a failed save) or the saved tiers. */
export function tierRows(typed: string | undefined, saved: EventPriceTier[] | undefined): TierRow[] {
  if (typed) {
    try {
      const rows: unknown = JSON.parse(typed);
      if (Array.isArray(rows)) return rows.map((r) => ({ ...blank(), ...(r as Partial<TierRow>) }));
    } catch {
      // Fall through to the saved tiers.
    }
  }
  if (saved?.length)
    return saved.map((t) => ({
      name: t.name,
      price: String(t.price),
      originalPrice: t.originalPrice === undefined ? "" : String(t.originalPrice),
      per: t.per ?? "",
    }));
  return [blank(), blank()];
}

// The prices of an event with more than one (Regular, VIP, Family of 4…).
// Rows are kept in state and sent as one JSON field ("priceTiers"); the
// server checks them (lib/event-input.ts) and sets the event's price to the
// cheapest. Between 2 and EVENT_PRICE_TIERS_MAX rows.
export function PriceTiersField({ initial, error }: { initial: TierRow[]; error?: string }) {
  const [rows, setRows] = useState<TierRow[]>(initial);
  const set = (i: number, patch: Partial<TierRow>) =>
    setRows((all) => all.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  return (
    <fieldset className={s.tiers} aria-describedby={error ? "price-tiers-error" : undefined}>
      <legend className={s.tiersLegend}>Prices</legend>
      <input type="hidden" name="priceTiers" value={JSON.stringify(rows)} />
      {rows.map((row, i) => (
        <div key={i} className={s.tierRow}>
          <TextField
            name={`tierName${i}`}
            label="Name"
            placeholder={i === 0 ? "Regular" : i === 1 ? "VIP" : "Family of 4"}
            value={row.name}
            onChange={(e) => set(i, { name: e.target.value })}
          />
          <TextField
            name={`tierPrice${i}`}
            label="Price (₦)"
            inputMode="numeric"
            placeholder="0 for free"
            value={row.price}
            onChange={(e) => set(i, { price: e.target.value })}
          />
          <TextField
            name={`tierOriginal${i}`}
            label="Usual price (₦)"
            inputMode="numeric"
            placeholder="Only for a discount"
            value={row.originalPrice}
            onChange={(e) => set(i, { originalPrice: e.target.value })}
          />
          <TextField
            name={`tierPer${i}`}
            label="Per"
            placeholder={EVENT_PRICE_PER_DEFAULT}
            value={row.per}
            onChange={(e) => set(i, { per: e.target.value })}
          />
          <Button
            variant="link"
            size="sm"
            className={s.tierRemove}
            disabled={rows.length <= 2}
            onClick={() => setRows((all) => all.filter((_, j) => j !== i))}
            aria-label={`Remove price ${i + 1}${row.name ? ` (${row.name})` : ""}`}
          >
            Remove
          </Button>
        </div>
      ))}
      <div className={s.tiersFoot}>
        <Button
          variant="secondary"
          size="sm"
          disabled={rows.length >= EVENT_PRICE_TIERS_MAX}
          onClick={() => setRows((all) => [...all, blank()])}
        >
          Add another price
        </Button>
        <span className={s.tiersHint}>
          “Per” is who the price covers (child, family, adult); child when empty. Cards show the cheapest as “From …”.
        </span>
      </div>
      {error && (
        <p id="price-tiers-error" className={s.tiersError}>
          {error}
        </p>
      )}
    </fieldset>
  );
}

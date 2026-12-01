"use client";

import { useState } from "react";
import { PRICE_RANGE, priceRangeLabel } from "@/events/lib/params";
import s from "./filters.module.css";

const naira = new Intl.NumberFormat("en-NG", { maximumFractionDigits: 0 });
const { min: LOW, max: HIGH, step: STEP } = PRICE_RANGE;

// "Price range slider": two handles on one track, ₦0 to ₦60,000+. The ends
// mean "no limit", so <FilterForm> leaves them out of the URL (data-default).
// The form applies on "change" (when a handle is let go), not while dragging.
export function PriceSlider({ min, max }: { min?: number; max?: number }) {
  const [low, setLow] = useState(min ?? LOW);
  const [high, setHigh] = useState(max ?? HIGH);
  const percent = (v: number) => ((v - LOW) / (HIGH - LOW)) * 100;

  return (
    <fieldset className={s.price}>
      <legend className={s.heading}>PRICE RANGE</legend>
      <p className={s.priceValue} aria-live="polite">
        {priceRangeLabel({ priceMin: low, priceMax: high < HIGH ? high : undefined })}
      </p>
      <div
        className={s.slider}
        style={{ "--from": `${percent(low)}%`, "--to": `${percent(high)}%` } as React.CSSProperties}
      >
        <input
          type="range"
          name="min"
          data-default={LOW}
          min={LOW}
          max={HIGH}
          step={STEP}
          value={low}
          aria-label="Lowest price"
          aria-valuetext={`₦${naira.format(low)}`}
          onChange={(e) => setLow(Math.min(Number(e.target.value), high))}
        />
        <input
          type="range"
          name="max"
          data-default={HIGH}
          min={LOW}
          max={HIGH}
          step={STEP}
          value={high}
          aria-label="Highest price"
          aria-valuetext={high < HIGH ? `₦${naira.format(high)}` : `₦${naira.format(HIGH)} or more`}
          onChange={(e) => setHigh(Math.max(Number(e.target.value), low))}
        />
      </div>
    </fieldset>
  );
}

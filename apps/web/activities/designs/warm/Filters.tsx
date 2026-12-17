"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import {
  AGE_BANDS,
  formatNaira,
  LISTING_FORMAT_LABELS,
  LISTING_FORMATS,
  SEASONS,
  WEEKDAY_SHORT_LABELS,
  WEEKDAYS,
} from "@bloom/core";
import { routes } from "@bloom/design-kit";
import { FILTER_COPY } from "@/activities/lib/copy";
import {
  type ActivityParams,
  ageLabel,
  clearFiltersHref,
  filterChips,
  href,
  keptFields,
  PRICE_RANGE,
} from "@/activities/lib/params";
import { FilterForm } from "@/site/components/FilterForm";
import { FiltersButton as SheetButton, WIDE } from "@/site/components/FilterSheet";
import { CloseIcon } from "@/site/components/icons";
import { ListingLink } from "@/site/components/ListingLink";
import s from "@/site/designs/warm/filters.module.css";
import { FilterIcon } from "@/site/designs/warm/icons";
import t from "@/site/designs/warm/tokens.module.css";
import own from "./activities.module.css";
import { HiddenFields } from "@/site/components/HiddenFields";

// "Filter panel" (Figma 703:15813), in the What's on panel's look: beside the
// results on wide screens, where every change applies straight away, and a
// sheet below 1024, applied with "Show results".
const SHEET_ID = "warm-activity-filters";

/** The round filter button above the results, on phones. */
export const FiltersButton = ({ active }: { active: number }) => (
  <SheetButton sheetId={SHEET_ID} active={active} className={s.openSheet}>
    <FilterIcon />
    {active > 0 && <span className={s.openCount}>{active}</span>}
  </SheetButton>
);

export function Filters({ params: p, areas }: { params: ActivityParams; areas: string[] }) {
  const clear = {
    href: clearFiltersHref(p),
    "aria-disabled": filterChips(p).length === 0 || undefined,
    children: "Clear all",
  };
  return (
    <FilterForm
      state={href(p)}
      action={routes.activities(p.category)}
      auto={WIDE}
      id={SHEET_ID}
      popover="auto"
      className={`${s.panel} ${own.filters}`}
      aria-label="Filters"
    >
      <HiddenFields fields={keptFields(p, ["age", "season", "area", "format", "day", "max"])} />
      <div className={s.top}>
        <button
          type="button"
          popoverTarget={SHEET_ID}
          popoverTargetAction="hide"
          className={s.closeSheet}
          aria-label="Close filters"
        >
          <CloseIcon width={16} height={16} />
        </button>
        <h2 className={s.sheetTitle}>Filters</h2>
        <ListingLink {...clear} className={s.clear} />
      </div>

      <Group title={FILTER_COPY.age.title}>
        {AGE_BANDS.map(({ id }) => (
          <ChipBox key={id} name="age" value={id} checked={p.ageBands.includes(id)}>
            {ageLabel(id)}
          </ChipBox>
        ))}
      </Group>
      <Group title={FILTER_COPY.season.title}>
        {SEASONS.map((season) => (
          <ChipBox key={season} name="season" value={season} checked={p.seasons.includes(season)}>
            {season}
          </ChipBox>
        ))}
      </Group>
      {areas.length > 0 && (
        <Group title={FILTER_COPY.area.title}>
          {areas.map((area) => (
            <ChipBox key={area} name="area" value={area} checked={p.areas.includes(area)}>
              {area}
            </ChipBox>
          ))}
        </Group>
      )}
      <Group title={FILTER_COPY.format.title}>
        {LISTING_FORMATS.map((format) => (
          <ChipBox key={format} name="format" value={format} checked={p.formats.includes(format)}>
            {LISTING_FORMAT_LABELS[format]}
          </ChipBox>
        ))}
      </Group>
      <Group title="Days">
        {WEEKDAYS.map((day) => (
          <ChipBox key={day} name="day" value={day} checked={p.days.includes(day)}>
            {WEEKDAY_SHORT_LABELS[day]}
          </ChipBox>
        ))}
      </Group>
      {/* Starts again from the address whenever its limit changes there. */}
      <PriceSlider key={p.priceMax} max={p.priceMax} />

      <div className={s.applyBar}>
        <ListingLink {...clear} className={s.applyClear} />
        <button type="submit" className={`${t.button} ${s.apply}`}>
          Show results
        </button>
      </div>
    </FilterForm>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className={s.section}>
      <legend className={s.heading}>{title.toUpperCase()}</legend>
      <div className={s.chips}>{children}</div>
    </fieldset>
  );
}

// A chip that is a checkbox (filled when ticked).
function ChipBox({
  name,
  value,
  checked,
  children,
}: {
  name: string;
  value: string;
  checked: boolean;
  children: ReactNode;
}) {
  return (
    <label className={`${t.chip} ${s.chip} ${own.option}`}>
      <input type="checkbox" name={name} value={value} defaultChecked={checked} className={t.visuallyHidden} />
      {children}
    </label>
  );
}

const { min: LOW, max: HIGH, step: STEP } = PRICE_RANGE;

// One handle: the most to pay. Its top means no limit, so the form leaves it
// out of the address there. It applies when let go, not while dragging.
function PriceSlider({ max }: { max?: number }) {
  const [high, setHigh] = useState(Math.min(max ?? HIGH, HIGH));
  const top = `${formatNaira(high)}${high === HIGH ? "+" : ""}`;
  return (
    <fieldset className={`${s.section} ${s.price}`}>
      <legend className={s.heading}>PRICE</legend>
      <p className={s.priceValue} aria-live="polite">
        {formatNaira(LOW)} – {top}
      </p>
      {/* Filled from the track's rounded end, 12px before ₦0's handle centre. */}
      <div className={s.slider} style={{ "--from": "-0.75rem", "--to": `${(high / HIGH) * 100}%` } as CSSProperties}>
        <input
          type="range"
          name="max"
          data-default={HIGH}
          min={LOW + STEP}
          max={HIGH}
          step={STEP}
          value={high}
          aria-label="Highest price"
          aria-valuetext={top}
          onChange={(e) => setHigh(Number(e.target.value))}
        />
      </div>
    </fieldset>
  );
}

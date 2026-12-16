import {
  AGE_BANDS,
  LISTING_FORMAT_LABELS,
  LISTING_FORMATS,
  SEASONS,
  WEEKDAY_SHORT_LABELS,
  WEEKDAYS,
} from "@bloom/core";
import { routes } from "@bloom/design-kit";
import { KeepFields } from "@/activities/components/KeepFields";
import { ACTIVITIES_COPY, FILTER_COPY } from "@/activities/lib/copy";
import {
  ageLabel,
  clearFiltersHref,
  filterChips,
  href,
  PRICE_LIMITS,
  type ActivityParams,
} from "@/activities/lib/params";
import { FilterForm } from "@/events/components/FilterForm";
import { FiltersButton as SheetButton, WIDE } from "@/events/components/FilterSheet";
import { CloseIcon } from "@/events/components/icons";
import { ListingLink } from "@/events/components/ListingLink";
import f from "@/events/designs/clean/filters.module.css";
import t from "@/events/designs/clean/tokens.module.css";
import { cx } from "@/events/lib/cx";
import { FilterGroup } from "./FilterGroup";
import s from "./filters.module.css";

// The filters: a row of dropdowns in the "Find your fit" panel on wide
// screens, each change applied straight away; on phones and tablets the same
// full-screen sheet as What's on (its styles too), applied with "Show results".
const SHEET_ID = "activity-filters";
const NAMES = ["age", "area", "format", "season", "day", "max"];

export const FiltersButton = ({ params }: { params: ActivityParams }) => (
  <SheetButton sheetId={SHEET_ID} active={filterChips(params).length} className={cx(t.buttonSecondary, f.openSheet)} />
);

export function Filters({
  params: p,
  areas,
  searchId,
  onShow,
}: {
  params: ActivityParams;
  areas: string[];
  /** The search form's id: "Show programmes" applies it, as the filters already are. */
  searchId: string;
  /** "Show programmes" also takes the visitor to the results. */
  onShow: () => void;
}) {
  const filtered = filterChips(p).length > 0;
  const clear = (className?: string) => (
    <ListingLink href={clearFiltersHref(p)} className={className} aria-disabled={!filtered || undefined}>
      Clear all
    </ListingLink>
  );
  const limits = [...new Set([...PRICE_LIMITS, ...(p.priceMax ? [p.priceMax] : [])])].sort((a, b) => a - b);
  // An area in the address that has nothing now still shows as ticked.
  const allAreas = [...new Set([...areas, ...p.areas])];
  return (
    <FilterForm
      action={routes.activities(p.category)}
      state={href(p)}
      auto={WIDE}
      id={SHEET_ID}
      popover="auto"
      aria-label="Filters"
      className={cx(f.card, s.fields)}
    >
      <KeepFields params={p} omit={NAMES} />
      <div className={s.sheetOnly}>
        <div className={f.head}>
          <button
            type="button"
            popoverTarget={SHEET_ID}
            popoverTargetAction="hide"
            className={f.closeSheet}
            aria-label="Close filters"
          >
            <CloseIcon width={16} height={16} />
          </button>
          <h2 className={f.title}>Filters</h2>
          {clear(f.clear)}
        </div>
      </div>

      <FilterGroup {...group("age", p.ageBands.map(ageLabel))}>
        {AGE_BANDS.map(({ id }) => (
          <Option key={id} name="age" value={id} checked={p.ageBands.includes(id)}>
            {ageLabel(id)}
          </Option>
        ))}
      </FilterGroup>
      <FilterGroup {...group("area", p.areas)}>
        {allAreas.map((area) => (
          <Option key={area} name="area" value={area} checked={p.areas.includes(area)}>
            {area}
          </Option>
        ))}
      </FilterGroup>
      <FilterGroup
        {...group(
          "format",
          p.formats.map((v) => LISTING_FORMAT_LABELS[v]),
        )}
      >
        {LISTING_FORMATS.map((format) => (
          <Option key={format} name="format" value={format} checked={p.formats.includes(format)}>
            {LISTING_FORMAT_LABELS[format]}
          </Option>
        ))}
      </FilterGroup>
      <FilterGroup {...group("season", p.seasons)}>
        {SEASONS.map((season) => (
          <Option key={season} name="season" value={season} checked={p.seasons.includes(season)}>
            {season}
          </Option>
        ))}
      </FilterGroup>
      <FilterGroup
        {...group("more", [
          ...(p.priceMax ? [upTo(p.priceMax)] : []),
          ...p.days.map((day) => WEEKDAY_SHORT_LABELS[day]),
        ])}
      >
        <label className={s.priceLabel}>
          Price
          <select
            name="max"
            data-default=""
            defaultValue={p.priceMax ?? ""}
            data-value={p.priceMax ?? ""}
            className={s.price}
          >
            <option value="">Any price</option>
            {limits.map((limit) => (
              <option key={limit} value={limit}>
                {upTo(limit)}
              </option>
            ))}
          </select>
        </label>
        <fieldset className={s.days}>
          <legend>Days</legend>
          {WEEKDAYS.map((day) => (
            <Option key={day} name="day" value={day} checked={p.days.includes(day)}>
              {WEEKDAY_SHORT_LABELS[day]}
            </Option>
          ))}
        </fieldset>
      </FilterGroup>

      <button type="submit" form={searchId} className={cx(t.button, s.show)} onClick={onShow}>
        {ACTIVITIES_COPY.show}
      </button>
      <div className={s.sheetOnly}>
        <div className={f.applyBar}>
          {clear(f.applyClear)}
          <button type="submit" className={cx(t.button, f.apply)}>
            Show results
          </button>
        </div>
      </div>
    </FilterForm>
  );
}

const upTo = (naira: number) => `Up to ₦${naira.toLocaleString("en-NG")}`;

function group(name: keyof typeof FILTER_COPY, choices: string[]) {
  const { title, none } = FILTER_COPY[name];
  return { title, value: { text: choices.join(", ") || none, chosen: choices.length > 0 } };
}

function Option({
  name,
  value,
  checked,
  children,
}: {
  name: string;
  value: string;
  checked: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className={cx(f.option, s.option)}>
      <input type="checkbox" className={f.box} name={name} value={value} defaultChecked={checked} />
      {children}
    </label>
  );
}

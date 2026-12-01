import { AGE_BANDS, areasOf, EVENT_GENRES, NIGERIAN_STATES, stateLabel } from "@bloom/core";
import { Disclosure } from "@/events/components/Disclosure";
import { CloseIcon } from "@/events/components/icons";
import { FilterForm } from "@/events/components/FilterForm";
import { ListingLink } from "@/events/components/ListingLink";
import { clearFiltersHref } from "@/events/lib/listing";
import { hasFilters, toSearch, type ListingParams } from "@/events/lib/params";
import { ChevronRightIcon } from "./icons";
import { PriceSlider } from "./PriceSlider";
import s from "./filters.module.css";
import t from "./tokens.module.css";

// "Filter panel — What's on" (Figma 1884:39347). Every change applies straight
// away on wide screens; on phones the panel is a sheet (opened by
// <FiltersButton>) whose "Show events" button applies it.
export const FILTERS_SHEET_ID = "warm-filters";
const WIDE = "(min-width: 64em)";

// States listed before "Show all 36 states".
const STATES_SHOWN = 8;

export function FiltersButton({ active }: { active: number }) {
  return (
    <button type="button" popoverTarget={FILTERS_SHEET_ID} className={`${t.chip} ${s.openSheet}`}>
      Filters{active > 0 && ` (${active})`}
    </button>
  );
}

export function Filters({ params: p }: { params: ListingParams }) {
  const shown = NIGERIAN_STATES.slice(0, STATES_SHOWN);
  const rest = NIGERIAN_STATES.slice(STATES_SHOWN);
  return (
    <FilterForm
      state={toSearch(p)}
      auto={WIDE}
      id={FILTERS_SHEET_ID}
      popover="auto"
      className={s.panel}
      aria-label="Filters"
    >
      {/* Keep the date view, search and sort when filters change. */}
      {p.view !== "week" && <input type="hidden" name="view" value={p.view} />}
      {p.date && <input type="hidden" name="date" value={p.date} />}
      {p.text && <input type="hidden" name="q" value={p.text} />}
      {p.sort !== "soonest" && <input type="hidden" name="sort" value={p.sort} />}
      {/* The other design's filters stay as they are. */}
      {p.prices.map((b) => (
        <input key={b} type="hidden" name="price" value={b} />
      ))}
      {p.types.map((type) => (
        <input key={type} type="hidden" name="type" value={type} />
      ))}
      {p.online && <input type="hidden" name="online" value="1" />}

      <div className={s.top}>
        <button
          type="button"
          popoverTarget={FILTERS_SHEET_ID}
          popoverTargetAction="hide"
          className={s.closeSheet}
          aria-label="Close filters"
        >
          <CloseIcon width={16} height={16} />
        </button>
        <h2 className={s.sheetTitle}>Filters</h2>
        {/* Always there, as drawn. */}
        <ListingLink href={clearFiltersHref(p)} className={s.clear} aria-disabled={!hasFilters(p) || undefined}>
          Clear all
        </ListingLink>
      </div>

      <fieldset className={s.section}>
        <legend className={s.heading}>AGE BANDS</legend>
        <div className={s.chips}>
          {AGE_BANDS.map((b) => (
            <ChipBox key={b.id} name="age" value={b.id} checked={p.ageBands.includes(b.id)}>
              {b.min}–{b.max}
            </ChipBox>
          ))}
        </div>
      </fieldset>

      {/* The same genres as the clean design, grouped; each group starts closed. */}
      <fieldset className={s.section}>
        <legend className={s.heading}>CATEGORY</legend>
        <ul className={s.states}>
          {EVENT_GENRES.map((g) => (
            <GenreRow key={g.group} group={g.group} genres={g.genres} params={p} />
          ))}
        </ul>
      </fieldset>

      <fieldset className={s.section}>
        <legend className={s.heading}>AREA</legend>
        <ul className={s.states}>
          {shown.map((state) => (
            <StateRow key={state} state={state} params={p} />
          ))}
        </ul>
        <Disclosure className={s.showAll} defaultOpen={rest.some((st) => p.states.includes(st))}>
          <summary>Show all {NIGERIAN_STATES.length - 1} states</summary>
          <ul className={s.states}>
            {rest.map((state) => (
              <StateRow key={state} state={state} params={p} />
            ))}
          </ul>
        </Disclosure>
      </fieldset>

      <div className={s.section}>
        <PriceSlider key={`${p.priceMin}-${p.priceMax}`} min={p.priceMin} max={p.priceMax} />
      </div>

      <div className={s.applyBar}>
        <button type="submit" className={`${t.button} ${s.apply}`}>
          Show events
        </button>
      </div>
    </FilterForm>
  );
}

// A genre group opens to "All of <group>" and its genres. "All of" has no
// name of its own: it ticks or clears the group's genres (see FilterForm).
function GenreRow({ group, genres, params: p }: { group: string; genres: readonly string[]; params: ListingParams }) {
  const ticked = genres.filter((g) => p.genres.includes(g)).length;
  return (
    <li>
      <Disclosure className={s.state} defaultOpen={ticked > 0}>
        <summary>
          {group}
          <ChevronRightIcon className={s.chevron} />
        </summary>
        <div className={s.chips}>
          <ChipBox controls={group} checked={ticked === genres.length}>
            All of {group}
          </ChipBox>
          {genres.map((genre) => (
            <ChipBox key={genre} name="genre" value={genre} group={group} checked={p.genres.includes(genre)}>
              {genre}
            </ChipBox>
          ))}
        </div>
      </Disclosure>
    </li>
  );
}

// A state opens to "All of <state>" and its areas.
function StateRow({ state, params: p }: { state: string; params: ListingParams }) {
  const areas = areasOf(state);
  const chosen = p.states.includes(state) || areas.some((a) => p.areas.includes(a));
  return (
    <li>
      <Disclosure className={s.state} defaultOpen={chosen}>
        <summary>
          {stateLabel(state)}
          <ChevronRightIcon className={s.chevron} />
        </summary>
        <div className={s.chips}>
          <ChipBox name="state" value={state} checked={p.states.includes(state)}>
            All of {state}
          </ChipBox>
          {areas.map((area) => (
            <ChipBox key={area} name="area" value={area} checked={p.areas.includes(area)}>
              {area}
            </ChipBox>
          ))}
        </div>
      </Disclosure>
    </li>
  );
}

// A chip that is a checkbox (filled when ticked).
function ChipBox({
  name,
  value,
  group,
  controls,
  checked,
  children,
}: {
  name?: string;
  value?: string;
  /** Ticked or cleared by the "All of" chip of this group. */
  group?: string;
  /** This is the "All of" chip for that group. */
  controls?: string;
  checked: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className={`${t.chip} ${s.chip}`}>
      <input
        type="checkbox"
        name={name}
        value={value}
        defaultChecked={checked}
        data-group={group}
        data-controls={controls}
        className={t.visuallyHidden}
      />
      {children}
    </label>
  );
}

"use client";

import { useState, type ReactNode } from "react";
import { AGE_BANDS, EVENT_GENRES, EVENT_TYPE_LABELS, EVENT_TYPES } from "@bloom/core";
import { CountBubble } from "@/events/components/CountBubble";
import { Disclosure } from "@/events/components/Disclosure";
import { FilterForm } from "@/site/components/FilterForm";
import { ApplyBar, SheetHead } from "@/events/components/FilterSheet";
import { FiltersButton as SheetButton, WIDE } from "@/site/components/FilterSheet";
import type { Places } from "@/events/lib/listing";
import { keptFields, type ListingParams, priceRangeLabel, toSearch } from "@/events/lib/params";
import { ArrowLeftIcon, ChevronRightIcon, FilterIcon } from "@/site/designs/warm/icons";
import { PriceSlider } from "./PriceSlider";
import s from "@/site/designs/warm/filters.module.css";
import t from "@/site/designs/warm/tokens.module.css";
import { HiddenFields } from "@/site/components/HiddenFields";

// "Filter panel — What's on" (Figma 1884:39347). Every change applies straight
// away on wide screens. Below 1024 the panel is a bottom sheet (opened by
// <FiltersButton>; phone Figma 2970:46053): age bands open, the other groups
// as rows that open on their own, and "Clear all" / "Show events" at the foot.
const SHEET_ID = "warm-filters";

// The choices this panel has fields for.
const SHOWN: (keyof ListingParams)[] = ["ageBands", "genres", "states", "areas", "priceMin", "priceMax", "types"];

// States listed before "Show all N".
const STATES_SHOWN = 8;

// The round filter button in the toolbar above the results (Figma 2966:47335).
export const FiltersButton = ({ active }: { active: number }) => (
  <SheetButton sheetId={SHEET_ID} active={active} className={s.openSheet}>
    <FilterIcon />
    {active > 0 && <span className={s.openCount}>{active}</span>}
  </SheetButton>
);

export function Filters({ params: p, places }: { params: ListingParams; places: Places }) {
  const shown = places.states.slice(0, STATES_SHOWN);
  const rest = places.states.slice(STATES_SHOWN);
  return (
    <FilterForm state={toSearch(p)} auto={WIDE} id={SHEET_ID} popover="auto" className={s.panel} aria-label="Filters">
      {/* Keep the date view, search, sort and the other design's filters. */}
      <HiddenFields fields={keptFields(p, SHOWN)} />
      {/* "Clear all" is always there, as drawn. */}
      <SheetHead
        sheetId={SHEET_ID}
        params={p}
        alwaysClear
        classes={{ root: s.top, close: s.closeSheet, title: s.sheetTitle, clear: s.clear }}
      />

      <fieldset className={s.section}>
        <legend className={s.heading}>AGE BAND</legend>
        <div className={s.chips}>
          {AGE_BANDS.map((b) => (
            <ChipBox key={b.id} name="age" value={b.id} checked={p.ageBands.includes(b.id)}>
              {b.min}–{b.max} years
            </ChipBox>
          ))}
        </div>
      </fieldset>

      {/* The same genres as the clean design, grouped; each group starts closed. */}
      {/* The same genres as the clean design, grouped; each group starts closed. */}
      <Drill
        title="GENRE"
        summary={summary(
          p.genres,
          EVENT_GENRES.map((g) => g.group),
        )}
      >
        <fieldset className={s.group}>
          <legend className={s.heading}>GENRE</legend>
          <ul className={s.states}>
            {EVENT_GENRES.map((g) => (
              <GenreRow key={g.group} group={g.group} genres={g.genres} params={p} />
            ))}
          </ul>
        </fieldset>
      </Drill>

      {/* Only places with upcoming events, each with how many it would show here. */}
      {places.states.length > 0 && (
        <Drill
          title="LOCATION"
          summary={summary(
            [...p.states, ...p.areas],
            places.states.map((st) => st.name),
          )}
        >
          <fieldset className={s.group}>
            <legend className={s.heading}>LOCATION</legend>
            <ul className={s.states}>
              {shown.map((state) => (
                <StateRow key={state.name} state={state} params={p} />
              ))}
            </ul>
            {rest.length > 0 && (
              <Disclosure className={s.showAll} defaultOpen={rest.some((st) => p.states.includes(st.name))}>
                <summary>Show all {places.states.length}</summary>
                <ul className={s.states}>
                  {rest.map((state) => (
                    <StateRow key={state.name} state={state} params={p} />
                  ))}
                </ul>
              </Disclosure>
            )}
          </fieldset>
        </Drill>
      )}

      <Drill title="PRICE" summary={priceRangeLabel(p)}>
        <PriceSlider key={`${p.priceMin}-${p.priceMax}`} min={p.priceMin} max={p.priceMax} />
      </Drill>

      {/* Clean's "More filters": the kind of event. */}
      <Drill
        title="MORE FILTERS"
        summary={summary(
          p.types.map((type) => EVENT_TYPE_LABELS[type]),
          EVENT_TYPES.map((type) => EVENT_TYPE_LABELS[type]),
        )}
      >
        <fieldset className={s.group}>
          <legend className={`${s.heading} ${s.headingMore}`}>MORE FILTERS</legend>
          <div className={s.chips}>
            {EVENT_TYPES.map((type) => (
              <ChipBox key={type} name="type" value={type} checked={p.types.includes(type)}>
                {EVENT_TYPE_LABELS[type]}
              </ChipBox>
            ))}
          </div>
        </fieldset>
      </Drill>

      <ApplyBar classes={{ root: s.applyBar, button: `${t.button} ${s.apply}`, clear: s.applyClear }} clear={p} />
    </FilterForm>
  );
}

// A group's row line: what's chosen, or else what there is to choose.
const summary = (chosen: string[], all: string[]) => (chosen.length ? chosen : all).join(" · ");

// A filter group. On wide screens it's simply shown. In the phone sheet it's
// a row (title, summary, chevron) that opens the group in place of the others,
// with a way back.
function Drill({ title, summary: line, children }: { title: string; summary: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={s.section} data-drill={open ? "open" : ""}>
      <button type="button" className={s.drillRow} aria-expanded={open} onClick={() => setOpen(true)}>
        <span className={s.drillText}>
          <span className={s.drillTitle}>{title}</span>
          <span className={s.drillSummary}>{line}</span>
        </span>
        <ChevronRightIcon />
      </button>
      <div className={s.drillBody}>
        <button type="button" className={s.back} onClick={() => setOpen(false)}>
          <ArrowLeftIcon />
          All filters
        </button>
        {children}
      </div>
    </div>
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
function StateRow({ state, params: p }: { state: Places["states"][number]; params: ListingParams }) {
  const chosen = p.states.includes(state.name) || state.areas.some((a) => p.areas.includes(a.name));
  return (
    <li>
      <Disclosure className={s.state} defaultOpen={chosen}>
        <summary>
          {state.name}
          <span className={s.stateEnd}>
            <Count count={state.count} />
            <ChevronRightIcon className={s.chevron} />
          </span>
        </summary>
        <div className={s.chips}>
          <ChipBox name="state" value={state.name} checked={p.states.includes(state.name)} count={state.count}>
            All of {state.name}
          </ChipBox>
          {state.areas.map((area) => (
            <ChipBox
              key={area.name}
              name="area"
              value={area.name}
              checked={p.areas.includes(area.name)}
              count={area.count}
            >
              {area.name}
            </ChipBox>
          ))}
        </div>
      </Disclosure>
    </li>
  );
}

const Count = ({ count }: { count: number }) => (
  <CountBubble count={count} className={s.count} hiddenClassName={t.visuallyHidden} />
);

// A chip that is a checkbox (filled when ticked).
function ChipBox({
  name,
  value,
  group,
  controls,
  checked,
  count,
  children,
}: {
  name?: string;
  value?: string;
  /** Ticked or cleared by the "All of" chip of this group. */
  group?: string;
  /** This is the "All of" chip for that group. */
  controls?: string;
  checked: boolean;
  /** How many events it would show, in a bubble. */
  count?: number;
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
      {count !== undefined && <Count count={count} />}
    </label>
  );
}

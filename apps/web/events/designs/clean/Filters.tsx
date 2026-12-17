import { AGE_BANDS, EVENT_GENRES, EVENT_TYPE_LABELS, EVENT_TYPES } from "@bloom/core";
import { Disclosure } from "@/events/components/Disclosure";
import { FilterForm } from "@/site/components/FilterForm";
import { CountBubble } from "@/events/components/CountBubble";
import { ApplyBar, SheetHead } from "@/events/components/FilterSheet";
import { FiltersButton as SheetButton, WIDE } from "@/site/components/FilterSheet";
import { ToggleIcon } from "@/site/components/icons";
import { Checkbox } from "@/events/components/Indeterminate";
import type { PlaceCount, Places } from "@/events/lib/listing";
import { keptFields, type ListingParams, PRICE_BANDS, toSearch } from "@/events/lib/params";
import s from "@/site/designs/clean/filters.module.css";
import t from "@/site/designs/clean/tokens.module.css";
import { HiddenFields } from "@/site/components/HiddenFields";

// The choices this panel has fields for.
const SHOWN: (keyof ListingParams)[] = ["ageBands", "genres", "states", "areas", "online", "prices", "types"];

// Areas shown before "Show all".
const AREAS_SHOWN = 8;

// On phones the card is a full-screen sheet (Figma "Filters sidebar (Full
// screen)", 2987:47553), opened by <FiltersButton>. Changes apply with its
// "Show results" button there, and straight away on wider screens.
const SHEET_ID = "filters-sheet";

export const FiltersButton = ({ active }: { active: number }) => (
  <SheetButton sheetId={SHEET_ID} active={active} className={`${t.buttonSecondary} ${s.openSheet}`} />
);

// The filter sidebar: a GET form that applies on every change.
export function Filters({ params, places, listEvent }: { params: ListingParams; places: Places; listEvent?: string }) {
  const p = params;
  return (
    <aside className={s.aside} aria-label="Filters">
      <FilterForm state={toSearch(p)} auto={WIDE} id={SHEET_ID} popover="auto" className={s.card}>
        {/* Keep the date view, search, sort and warm's price range when filters change. */}
        <HiddenFields fields={keptFields(p, SHOWN)} />
        <SheetHead
          sheetId={SHEET_ID}
          params={p}
          alwaysClear
          classes={{ root: s.head, close: s.closeSheet, title: s.title, clear: s.clear }}
        />

        <Group
          title="Age band"
          note={summary(AGE_BANDS.filter((b) => p.ageBands.includes(b.id)).map(ageLabel), "All age bands")}
          open={p.ageBands.length > 0}
        >
          {AGE_BANDS.map((b) => (
            <Option key={b.id} name="age" value={b.id} checked={p.ageBands.includes(b.id)} top>
              {ageLabel(b)}
            </Option>
          ))}
        </Group>

        <Group title="Genre" note="Choose one or more event types" open>
          {EVENT_GENRES.map((g) => {
            const ticked = g.genres.filter((genre) => p.genres.includes(genre)).length;
            return (
              <Parent
                key={g.group}
                label={g.group}
                controls={g.group}
                checked={ticked === g.genres.length}
                indeterminate={ticked > 0 && ticked < g.genres.length}
                open={ticked > 0}
              >
                {g.genres.map((genre) => (
                  <Option key={genre} name="genre" value={genre} group={g.group} checked={p.genres.includes(genre)}>
                    {genre}
                  </Option>
                ))}
              </Parent>
            );
          })}
        </Group>

        {/* Only places with upcoming events, each with how many it would show here. */}
        {(places.states.length > 0 || places.online !== undefined) && (
          <Group title="Location" note="Choose a location" open>
            {places.states.map((state) => {
              const hidden = state.areas.slice(AREAS_SHOWN);
              const fold = hidden.length > 2;
              const ticked = p.states.includes(state.name) || state.areas.some((a) => p.areas.includes(a.name));
              return (
                <Parent
                  key={state.name}
                  label={state.name}
                  name="state"
                  value={state.name}
                  checked={p.states.includes(state.name)}
                  count={state.count}
                  open={ticked}
                >
                  {(fold ? state.areas.slice(0, AREAS_SHOWN) : state.areas).map((area) => (
                    <AreaOption key={area.name} area={area} params={p} />
                  ))}
                  {fold && (
                    // Keep a ticked area visible.
                    <Disclosure className={s.showAll} defaultOpen={hidden.some((a) => p.areas.includes(a.name))}>
                      <summary>Show all {state.areas.length}</summary>
                      {hidden.map((area) => (
                        <AreaOption key={area.name} area={area} params={p} />
                      ))}
                    </Disclosure>
                  )}
                </Parent>
              );
            })}
            {places.online !== undefined && (
              <Option name="online" value="1" checked={p.online} count={places.online} top>
                Online
              </Option>
            )}
          </Group>
        )}

        <Group
          title="Price"
          note={summary(
            PRICE_BANDS.filter((b) => p.prices.includes(b.id)).map((b) => b.label),
            "Any price",
          )}
          open={p.prices.length > 0}
        >
          {PRICE_BANDS.map((b) => (
            <Option key={b.id} name="price" value={b.id} checked={p.prices.includes(b.id)} top>
              {b.label}
            </Option>
          ))}
        </Group>

        <Disclosure className={s.more} defaultOpen={p.types.length > 0}>
          <summary>More filters</summary>
          {EVENT_TYPES.map((type) => (
            <Option key={type} name="type" value={type} checked={p.types.includes(type)} top>
              {EVENT_TYPE_LABELS[type]}
            </Option>
          ))}
        </Disclosure>

        <ApplyBar clear={p} classes={{ root: s.applyBar, button: `${t.button} ${s.apply}`, clear: s.applyClear }} />
      </FilterForm>

      <section className={`${s.good} ${s.extras}`} aria-labelledby="good-to-know">
        <h2 id="good-to-know" className={t.eyebrow}>
          GOOD TO KNOW
        </h2>
        <ul className={s.goodList}>
          <li>Bloom lists events for information only. We do not take bookings or payment.</li>
          <li>Check the age range and whether a parent should stay.</li>
          <li>Weekly sessions repeat on the same day and time.</li>
          <li>Spotted a problem? Report a concern on any event.</li>
        </ul>
      </section>

      <section className={`${s.organisers} ${s.extras}`} aria-labelledby="for-organisers">
        <p className={t.eyebrow}>FOR ORGANISERS</p>
        <h2 id="for-organisers" className={s.organisersTitle}>
          Run a weekly session?
        </h2>
        <p className={s.organisersLead}>
          List your events on Bloom for free and reach parents looking for something to do this week.
        </p>
        {listEvent && (
          <a href={listEvent} className={t.buttonSecondary}>
            List an event
          </a>
        )}
      </section>
    </aside>
  );
}

const ageLabel = (b: { min: number; max: number }) => `${b.min}–${b.max} years`;

// What a group's choices come to, or `none` when nothing is ticked.
const summary = (labels: string[], none: string) => (labels.length ? labels.join(", ") : none);

// `note`: the line under the title in the phone sheet.
function Group({
  title,
  note,
  open,
  children,
}: {
  title: string;
  note?: string;
  open: boolean;
  children: React.ReactNode;
}) {
  return (
    <Disclosure className={s.group} defaultOpen={open}>
      <summary>
        <span className={s.groupTitle}>
          {title}
          {note && <span className={s.groupNote}>{note}</span>}
        </span>
        <ToggleIcon className={s.toggle} />
      </summary>
      {children}
    </Disclosure>
  );
}

interface OptionProps {
  name: string;
  value: string;
  checked: boolean;
  /** A first-level option (no indent, bold). */
  top?: boolean;
  /** Ticked by the "select all" box of this group. */
  group?: string;
  /** How many events it would show, in a bubble. */
  count?: number;
  children: React.ReactNode;
}

function Option({ name, value, checked, top, group, count, children }: OptionProps) {
  return (
    <label className={`${s.option} ${top ? s.optionTop : ""}`}>
      <input type="checkbox" className={s.box} name={name} value={value} defaultChecked={checked} data-group={group} />
      {children}
      {count !== undefined && <Count count={count} />}
    </label>
  );
}

function AreaOption({ area, params: p }: { area: PlaceCount; params: ListingParams }) {
  return (
    <Option name="area" value={area.name} checked={p.areas.includes(area.name)} count={area.count}>
      {area.name}
    </Option>
  );
}

const Count = ({ count }: { count: number }) => (
  <CountBubble count={count} className={s.count} hiddenClassName={t.visuallyHidden} />
);

// A first-level option with its own children, opened and closed by the toggle.
// Starts open unless `open` says otherwise (genre groups and states start
// closed unless they or one of their options is ticked).
function Parent({
  label,
  name,
  value,
  controls,
  checked,
  indeterminate,
  open = true,
  count,
  children,
}: {
  label: string;
  name?: string;
  value?: string;
  controls?: string;
  checked: boolean;
  indeterminate?: boolean;
  open?: boolean;
  count?: number;
  children: React.ReactNode;
}) {
  return (
    <Disclosure className={s.sub} defaultOpen={open}>
      <summary>
        <span className={`${s.option} ${s.optionTop}`}>
          <label className={s.optionLabel}>
            <Checkbox
              className={s.box}
              name={name}
              value={value}
              defaultChecked={checked}
              indeterminate={indeterminate}
              data-controls={controls}
            />
            {label}
          </label>
          {count !== undefined && <Count count={count} />}
          <ToggleIcon className={s.toggle} />
        </span>
      </summary>
      {children}
    </Disclosure>
  );
}

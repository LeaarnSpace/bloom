import type { ReactNode } from "react";
import { SORTS, toSearch, type ListingParams } from "@/events/lib/params";
import { FilterForm } from "./FilterForm";

// "Sort: Soonest start ▾" above the results, in both designs: a select that
// applies as soon as it changes (a GET form without JavaScript).
export function SortMenu({
  params,
  classes,
  arrow = "▾",
}: {
  params: ListingParams;
  classes: { form?: string; label?: string; prefix?: string };
  /** Drawn after the select; each design has its own. */
  arrow?: ReactNode;
}) {
  // Every other choice rides along as hidden fields.
  const keep = new URLSearchParams(toSearch({ ...params, sort: "soonest" }));
  return (
    <FilterForm state={toSearch(params)} auto className={classes.form}>
      {[...keep].map(([name, value], i) => (
        <input key={`${name}-${i}`} type="hidden" name={name} value={value} />
      ))}
      <label className={classes.label}>
        <span className={classes.prefix}>Sort:</span>
        <select name="sort" defaultValue={params.sort} data-value={params.sort}>
          {SORTS.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>
        <span aria-hidden>{arrow}</span>
      </label>
      <noscript>
        <button type="submit">Sort</button>
      </noscript>
    </FilterForm>
  );
}

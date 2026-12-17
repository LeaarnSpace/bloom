import type { ReactNode } from "react";
import { FilterForm } from "@/site/components/FilterForm";
import type { SortOption } from "@/site/lib/sort";
import { HiddenFields } from "./HiddenFields";

/** What a listing gives its sort (each listing's lib builds it from its choices). */
export interface SortChoice {
  options: SortOption[];
  /** The sort chosen; the first option is the default, left out of the address. */
  value: string;
  /** The search the page was rendered for (see FilterForm). */
  state: string;
  /** Every other choice, sent along as hidden fields. */
  keep: [string, string][];
  /** The listing's address without its query; What's on by default. */
  action?: string;
}

// "Sort: Soonest start ▾" above the results, on every listing in both designs:
// a select that applies as soon as it changes (a GET form without JavaScript).
export function SortSelect({
  options,
  value,
  state,
  keep,
  action,
  classes,
  arrow = "▾",
}: SortChoice & {
  classes: { form?: string; label?: string; prefix?: string };
  /** Drawn after the select; each design has its own. */
  arrow?: ReactNode;
}) {
  return (
    <FilterForm state={state} auto action={action} className={classes.form}>
      <HiddenFields fields={keep} />
      <label className={classes.label}>
        <span className={classes.prefix}>Sort:</span>
        <select name="sort" defaultValue={value} data-value={value} data-default={options[0]?.id}>
          {options.map((o) => (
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

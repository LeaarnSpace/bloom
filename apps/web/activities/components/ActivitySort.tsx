"use client";

import type { ReactNode } from "react";
import { routes } from "@bloom/design-kit";
import { FilterForm } from "@/events/components/FilterForm";
import { href, SORTS, type ActivityParams } from "@/activities/lib/params";
import { KeepFields } from "./KeepFields";

/** "Sort: Soonest start ▾": applies as soon as it changes, as on What's on. */
export function ActivitySort({
  params,
  classes,
  arrow = "▾",
}: {
  params: ActivityParams;
  classes: { form?: string; label?: string; prefix?: string };
  arrow?: ReactNode;
}) {
  return (
    <FilterForm state={href(params)} auto action={routes.activities(params.category)} className={classes.form}>
      <KeepFields params={params} omit={["sort"]} />
      <label className={classes.label}>
        <span className={classes.prefix}>Sort:</span>
        <select name="sort" defaultValue={params.sort} data-value={params.sort} data-default="soonest">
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

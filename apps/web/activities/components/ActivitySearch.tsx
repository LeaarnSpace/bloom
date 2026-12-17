"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { FilterForm } from "@/site/components/FilterForm";
import { ACTIVITIES_COPY } from "@/activities/lib/copy";
import { type ActivityParams, href, keptFields } from "@/activities/lib/params";
import { routes } from "@bloom/design-kit";
import { HiddenFields } from "@/site/components/HiddenFields";

/** The activities page's search, keeping the other choices. The button goes in `children`. */
export function ActivitySearch({
  params,
  id,
  icon,
  auto,
  classes,
  children,
}: {
  params: ActivityParams;
  /** For a button outside the form (its `form` attribute). */
  id?: string;
  /** Also apply on leaving the field, for a design without its own button. */
  auto?: boolean;
  icon: ReactNode;
  classes: { form?: string; input?: string };
  children?: ReactNode;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const text = params.text ?? "";
  // Follows the address: "Clear all" and the back button change the search too.
  useEffect(() => {
    if (ref.current) ref.current.value = text;
  }, [text]);
  return (
    <FilterForm
      state={href(params)}
      action={routes.activities(params.category)}
      auto={auto}
      id={id}
      onSubmit={(e) => {
        // Already applied: don't add the same address to the history again.
        const shown = new URLSearchParams(window.location.search).get("q") ?? "";
        if (ref.current?.value.trim() === shown) e.preventDefault();
      }}
      role="search"
      className={classes.form}
    >
      <HiddenFields fields={keptFields(params, ["q"])} />
      {icon}
      <input
        ref={ref}
        name="q"
        type="search"
        defaultValue={text}
        // An emptied search leaves the address clean (see FilterForm).
        data-default=""
        aria-label={ACTIVITIES_COPY.search}
        placeholder={ACTIVITIES_COPY.search}
        autoComplete="off"
        className={classes.input}
      />
      {children}
    </FilterForm>
  );
}

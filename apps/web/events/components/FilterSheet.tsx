import type { ReactNode } from "react";
import { CloseIcon } from "@/events/components/icons";
import { ListingLink } from "@/events/components/ListingLink";
import { clearFiltersHref } from "@/events/lib/listing";
import { hasFilters, keptFields, type ListingParams } from "@/events/lib/params";

// The parts both designs' filter panels share. Each design passes its own
// classes; the panel is a GET <FilterForm> that, on phones, is a popover sheet
// opened by <FiltersButton> and applied with <ApplyBar>.

/** Wide screens apply every change straight away; below, the sheet's button does. */
export const WIDE = "(min-width: 64em)";

export function FiltersButton({
  sheetId,
  active,
  className,
  children,
}: {
  sheetId: string;
  active: number;
  className?: string;
  /** Drawn instead of the words (an icon); the words become its label. */
  children?: ReactNode;
}) {
  const label = `Filters${active > 0 ? ` (${active})` : ""}`;
  return (
    <button type="button" popoverTarget={sheetId} className={className} aria-label={children ? label : undefined}>
      {children ?? label}
    </button>
  );
}

/**
 * Hidden fields for the choices a panel doesn't show (date view, search, sort,
 * and the other design's filters), so applying it keeps them.
 */
export function KeepParams({ params, omit }: { params: ListingParams; omit: (keyof ListingParams)[] }) {
  return keptFields(params, omit).map(([name, value], i) => (
    <input key={`${name}-${value}-${i}`} type="hidden" name={name} value={value} />
  ));
}

/** The sheet's top row: close (phones only), title and "Clear all". */
export function SheetHead({
  sheetId,
  params,
  alwaysClear = false,
  classes,
}: {
  sheetId: string;
  params: ListingParams;
  /** Show "Clear all" (disabled) even with nothing to clear. */
  alwaysClear?: boolean;
  classes: { root?: string; close?: string; title?: string; clear?: string };
}) {
  const filtered = hasFilters(params);
  return (
    <div className={classes.root}>
      <button
        type="button"
        popoverTarget={sheetId}
        popoverTargetAction="hide"
        className={classes.close}
        aria-label="Close filters"
      >
        <CloseIcon width={16} height={16} />
      </button>
      <h2 className={classes.title}>Filters</h2>
      {(filtered || alwaysClear) && (
        <ListingLink href={clearFiltersHref(params)} className={classes.clear} aria-disabled={!filtered || undefined}>
          Clear all
        </ListingLink>
      )}
    </div>
  );
}

/**
 * The sheet's "Show results" button (hidden on wide screens by the design).
 * With `clear`, a "Clear all" beside it (clean 2987:47553, warm 2970:46117).
 */
export function ApplyBar({
  clear,
  classes,
}: {
  /** The page's choices, for the "Clear all" link. */
  clear?: ListingParams;
  classes: { root?: string; button?: string; clear?: string };
}) {
  return (
    <div className={classes.root}>
      {clear && (
        <ListingLink
          href={clearFiltersHref(clear)}
          className={classes.clear}
          aria-disabled={!hasFilters(clear) || undefined}
        >
          Clear all
        </ListingLink>
      )}
      <button type="submit" className={classes.button}>
        Show results
      </button>
    </div>
  );
}

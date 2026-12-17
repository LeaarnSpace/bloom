import { CloseIcon } from "@/site/components/icons";
import { ListingLink } from "@/site/components/ListingLink";
import { clearFiltersHref } from "@/events/lib/listing";
import { BROWSE_COPY } from "@/events/lib/browse";
import { hasFilters, type ListingParams } from "@/events/lib/params";

// The parts both designs' What's on filter panels share (with
// site/components/FilterSheet.tsx). Each design passes its own classes; the
// sheet is applied with <ApplyBar>.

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
          {BROWSE_COPY.clearAll}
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
          {BROWSE_COPY.clearAll}
        </ListingLink>
      )}
      <button type="submit" className={classes.button}>
        Show results
      </button>
    </div>
  );
}

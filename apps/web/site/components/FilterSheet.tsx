import type { ReactNode } from "react";

// The filter panels of every listing, in both designs: a GET <FilterForm>
// that, on phones, is a popover sheet opened by <FiltersButton>.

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

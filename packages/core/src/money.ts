// Naira amounts, the one way every app writes and reads them. Bloom prices are
// whole naira (never kobo).

const NAIRA = new Intl.NumberFormat("en-NG", { maximumFractionDigits: 0 });

/** 7500 → "₦7,500". */
export function formatNaira(amount: number): string {
  return `₦${NAIRA.format(amount)}`;
}

/**
 * Whole naira as a person types it: "7,500", "₦7500", "7 500". Blank gives
 * undefined (no amount); anything that isn't a whole number gives null.
 */
export function parseNaira(raw: string): number | undefined | null {
  const digits = raw.replace(/[₦,\s]/g, "");
  if (!digits) return undefined;
  return /^\d+$/.test(digits) ? Number(digits) : null;
}

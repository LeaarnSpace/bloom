/**
 * Puts rows read for several statuses in one query into the order the caller
 * gave the statuses. The sort is stable, so each group keeps the query's order.
 */
export const inStatusOrder = <T extends { status: string }>(rows: T[], statuses: readonly string[]): T[] =>
  rows.sort((a, b) => statuses.indexOf(a.status) - statuses.indexOf(b.status));

/** Each id once; a bulk read needs nothing more. */
export const unique = (ids: readonly string[]): string[] => [...new Set(ids)];

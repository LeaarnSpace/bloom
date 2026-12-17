// The sort choices, worded once for What's on and the activities pages.
const SORT_LABELS = {
  soonest: "Soonest start",
  price_asc: "Price: low to high",
  price_desc: "Price: high to low",
  newest: "Newest",
} as const;

export interface SortOption<T extends string = string> {
  id: T;
  label: string;
}

/** The listed sorts, in order; the first is the default. */
export const sortOptions = <T extends keyof typeof SORT_LABELS>(ids: readonly T[]): SortOption<T>[] =>
  ids.map((id) => ({ id, label: SORT_LABELS[id] }));

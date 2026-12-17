import { categoryBySlug, CATEGORIES, type CategorySlug } from "@bloom/core";
import { ageLabel, clearAllHref, DEFAULT_PARAMS, href, SORTS, type ActivityParams } from "./params";

// The words both designs show (clean's, Figma 434:5395 and 434:5457).

export const ACTIVITIES_COPY = {
  title: "Activities for your child",
  lead: "Browse by age band, area, format and season. Every listing shows the dates, price and where the provider stands on trust — no account needed to look around.",
  search: "Search an activity or provider",
  panel: "Find your fit",
  show: "Show programmes",
  noMatches: "No matches yet",
  related: "Related options",
  relatedLead: "Other activities your child might enjoy.",
  allCategories: "All categories",
  clear: "Clear filters",
  clearAll: "Clear all",
  searchButton: "Search",
  unavailable: "No activities yet",
  seeAll: "See all activities",
  noPayment: "No payment is taken on Bloom. Fees are agreed directly with the provider.",
};

const CATEGORY_CHIPS = CATEGORIES.map(({ slug, short }) => ({ slug, label: short }));

/**
 * The category row: "All categories", then each category. One with no
 * activities yet is shown but not a link, unless it's the one being looked at.
 */
export function categoryChips(p: ActivityParams, open: CategorySlug[]) {
  return [{ slug: undefined, label: ACTIVITIES_COPY.allCategories }, ...CATEGORY_CHIPS].map(({ slug, label }) => ({
    key: slug ?? "all",
    label,
    href: href(p, { category: slug }),
    current: p.category === slug,
    available: !slug || open.includes(slug) || p.category === slug,
  }));
}

/** The buttons when nothing matches; the first is the main one. */
export function emptyActions(p: ActivityParams): { label: string; href: string; primary: boolean }[] {
  return [
    ...(chosen(p) ? [{ label: ACTIVITIES_COPY.clear, href: clearAllHref(p), primary: true }] : []),
    { label: ACTIVITIES_COPY.seeAll, href: href(DEFAULT_PARAMS), primary: !chosen(p) },
  ];
}

const pluralActivities = (n: number) => `${n} ${n === 1 ? "activity" : "activities"}`;

/** "3 activities in STEM" */
export function resultsTitle(p: ActivityParams, total: number): string {
  const category = p.category && categoryBySlug(p.category)?.short;
  return `${pluralActivities(total)}${category ? ` in ${category}` : ""}`;
}

/** The page's browser tab title. */
export const pageTitle = (category?: string) =>
  `${(category && categoryBySlug(category)?.name) || "Activities"} for children`;

/** Something is searched for or filtered, besides the category. */
export const chosen = (p: ActivityParams) => href(p, { sort: "soonest" }) !== clearAllHref({ ...p, sort: "soonest" });

/** "Nothing matches “Gymnastics” for ages 5–6 years, in Ikoyi." */
export function emptyTitle(p: ActivityParams): string {
  const category = p.category && categoryBySlug(p.category)?.short;
  if (!chosen(p)) return `No ${category ? `${category} ` : ""}activities yet.`;
  const what = p.text ? `“${p.text}”` : category ? `your choices in ${category}` : "your choices";
  const ages = p.ageBands.length
    ? ` for ages ${p.ageBands.map((b) => ageLabel(b).replace(" years", "")).join(", ")}`
    : "";
  const where = p.areas.length ? ` in ${p.areas.join(", ")}` : "";
  return `Nothing matches ${what}${ages}${where}.`;
}

const EMPTY_LEAD =
  "That is a narrow search, and it does not mean there is nothing for your child. Here is what usually helps.";

/** For an empty category with nothing else chosen, a "narrow search" would be wrong. */
export const emptyLead = (p: ActivityParams) =>
  chosen(p) ? EMPTY_LEAD : "There is nothing here just yet. Have a look at the other activities on Bloom.";

/** "Sorted by soonest start" */
export const sortNote = (p: ActivityParams) => `Sorted by ${SORTS.find((s) => s.id === p.sort)!.label.toLowerCase()}`;

/** The "Run a children's programme?" strip (warm). */
export const PROVIDER_STRIP_COPY = {
  title: "Run a children’s programme?",
  lead: "Reach families looking for meaningful activities and experiences.",
  button: "Become a provider",
};

/** The words on the filters: each group's title, and what it says with nothing chosen. */
export const FILTER_COPY = {
  age: { title: "Age band", none: "Choose an age band" },
  area: { title: "Area", none: "Choose area" },
  format: { title: "Format", none: "Any format" },
  season: { title: "Season", none: "All" },
  more: { title: "More filters", none: "Price, days" },
};

/** "Show 12 more activities" */
export const showMoreLabel = (left: number) => `Show ${left} more ${left === 1 ? "activity" : "activities"}`;

// Shared vocabulary for providers and listings. Forms offer these as choices
// and server actions validate against them, so an unknown value is never stored.
// States and areas are in the database instead (locations.ts), kept by staff.

// Categories, as parents browse them: the interests, then the inclusive
// programmes for children with additional needs (the home page's two sections). `short` is the label on cards,
// `slug` its web address (/activities/stem) and its key on the home page.
export const CATEGORIES = [
  { slug: "physical", name: "Physical & Athletic Development", short: "Physical & Athletic" },
  { slug: "creative", name: "Creative & Expressive Arts", short: "Creative Arts" },
  { slug: "cognitive", name: "Cognitive & Academic Enrichment", short: "Academic Enrichment" },
  { slug: "stem", name: "Science, Technology, Engineering & Math (STEM)", short: "STEM" },
  { slug: "life-skills", name: "Life Skills & Practical Development", short: "Life Skills" },
  { slug: "social-emotional", name: "Social & Emotional Development", short: "Social & Emotional" },
  { slug: "spiritual", name: "Spiritual & Soulical Development", short: "Spiritual" },
  { slug: "socio-cultural", name: "Socio-Cultural Development", short: "Socio-Cultural" },
  { slug: "physical-medical", name: "Physical & Medical Needs", short: "Physical & Medical" },
  { slug: "sensory", name: "Sensory Needs", short: "Sensory Needs" },
  { slug: "learning", name: "Learning & Intellectual Differences", short: "Learning Differences" },
  { slug: "neurodevelopmental", name: "Neurodevelopmental & Mental Health", short: "Neurodevelopmental" },
] as const;

export type Category = (typeof CATEGORIES)[number]["name"];
export type CategorySlug = (typeof CATEGORIES)[number]["slug"];

export const categoryBySlug = (slug: string) => CATEGORIES.find((c) => c.slug === slug);
export const categoryByName = (name: string) => CATEGORIES.find((c) => c.name === name);

export function isCategory(value: string): value is Category {
  return CATEGORIES.some((c) => c.name === value);
}

export function categoryShortName(name: string): string {
  return CATEGORIES.find((c) => c.name === name)?.short ?? name;
}

/** Every category a listing is in (older listings have only `category`). */
export const listingCategories = (l: { category: string; categories?: string[] }): string[] =>
  l.categories?.length ? l.categories : l.category ? [l.category] : [];

/**
 * A listing's categories as chosen in a form: known ones only, once each, in
 * CATEGORIES order, with `category` the first ("" when none are chosen).
 */
export function chosenCategories(names: readonly string[]): { category: string; categories: string[] } {
  const categories: string[] = CATEGORIES.filter((c) => names.includes(c.name)).map((c) => c.name);
  return { category: categories[0] ?? "", categories };
}

export const AGE_BANDS = [
  { id: "5-6", min: 5, max: 6 },
  { id: "7-9", min: 7, max: 9 },
  { id: "10-12", min: 10, max: 12 },
  { id: "13-15", min: 13, max: 15 },
] as const;

export type AgeBand = (typeof AGE_BANDS)[number]["id"];

export function isAgeBand(value: string): value is AgeBand {
  return AGE_BANDS.some((b) => b.id === value);
}

export const GROUP_SIZES = [
  "One to one",
  "Up to 4 per coach",
  "Up to 6 per coach",
  "Up to 10 per coach",
  "Up to 20 per coach",
];

export const SEASONS = [
  "All year",
  "School term",
  "School holidays (Easter)",
  "School holidays (August)",
  "School holidays (December)",
];

export const LISTING_FORMATS = ["venue", "home", "online"] as const;
export type ListingFormat = (typeof LISTING_FORMATS)[number];

export const PRICE_BASES = ["programme", "session", "week", "month", "term"] as const;
export type PriceBasis = (typeof PRICE_BASES)[number];

export const WEEKDAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
export type Weekday = (typeof WEEKDAYS)[number];

export const FREQUENCIES = ["weekly", "fortnightly", "monthly"] as const;
export type Frequency = (typeof FREQUENCIES)[number];

export const BUSINESS_TYPES = [
  "Sole proprietor",
  "Business name",
  "Limited company",
  "Incorporated trustees (NGO, church or school)",
];

export const QUALIFICATION_LIMIT = 10;

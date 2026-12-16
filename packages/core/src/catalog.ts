import type { GeoPoint } from "./domain";

// Shared vocabulary for providers and listings. Forms offer these as choices
// and server actions validate against them, so an unknown value is never stored.

// Supported cities with a centre point and the areas parents search by.
// Listings use the city centre until a map picker / geocoder is chosen.
export const CITIES: { name: string; centre: GeoPoint; areas: string[] }[] = [
  {
    name: "Lagos",
    centre: { lat: 6.5244, lng: 3.3792 },
    areas: ["Ajah", "Gbagada", "Ikeja", "Ikoyi", "Lekki", "Magodo", "Ojodu", "Surulere", "Victoria Island", "Yaba"],
  },
  {
    name: "Abuja",
    centre: { lat: 9.0765, lng: 7.3986 },
    areas: ["Asokoro", "Garki", "Gwarinpa", "Jabi", "Maitama", "Wuse 2"],
  },
  { name: "Port Harcourt", centre: { lat: 4.8156, lng: 7.0498 }, areas: ["GRA", "Rumuola", "Trans-Amadi"] },
  { name: "Ibadan", centre: { lat: 7.3775, lng: 3.947 }, areas: ["Bodija", "Jericho", "Ring Road"] },
  { name: "Kano", centre: { lat: 12.0022, lng: 8.592 }, areas: ["Nassarawa GRA", "Sabon Gari"] },
  { name: "Enugu", centre: { lat: 6.4584, lng: 7.5464 }, areas: ["GRA", "Independence Layout", "New Haven"] },
  { name: "Benin City", centre: { lat: 6.335, lng: 5.6037 }, areas: ["GRA", "Ugbowo"] },
];

export function cityOfArea(area: string, city?: string): (typeof CITIES)[number] | undefined {
  return CITIES.find((c) => (city === undefined || c.name === city) && c.areas.includes(area));
}

// Interest categories, as parents browse them. `short` is the label on cards,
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

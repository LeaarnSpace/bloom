import type { AgeBand, CategorySlug, ListingFormat, LocalDate, PriceBasis, Weekday } from "@bloom/core";
import type { Picture } from "./pictures";

/** An activity as cards, filters and search use it: public fields only, already in words. */
export interface ActivityCard {
  id: string;
  title: string;
  /** The first of `categories`: its label, picture and share preview. */
  category: CategorySlug;
  /** Every category it is found in. */
  categories: CategorySlug[];
  /** "Physical & Athletic · Swimming" */
  eyebrow: string;
  tags: string[];
  provider: { slug: string; name: string; logo?: Picture };
  /** "Gbagada", "Online" (the card's short place). */
  place: string;
  area?: string;
  city: string;
  ageBands: AgeBand[];
  /** "7–9 years" */
  ages: string;
  format?: ListingFormat;
  /** "In person" */
  formatLabel: string;
  season?: string;
  days: Weekday[];
  /** "School holidays (December) · 14 Dec 2026 – 18 Dec 2026" */
  dates: string;
  /** "Mon–Fri, 9–11am" */
  when: string;
  /** "14 – 18 Dec", "Saturdays": the dates in a few words, for sharing. */
  run: string;
  /** Its next session from the day this was built; undefined without dates. */
  next?: LocalDate;
  /** Naira; undefined: "Price on request". */
  price?: number;
  /** "₦45,000" */
  priceLabel: string;
  priceBasis?: PriceBasis;
  rating?: { average: number; count: number };
  picture?: Picture;
  createdAt: string;
}

/** "Gbagada, Lagos", "Online" */
export const placeText = ({ place, city, format }: Pick<ActivityCard, "place" | "city" | "format">): string =>
  format === "online" || place === city ? place : `${place}, ${city}`;

/** "₦45,000 per programme" */
export const priceText = ({ priceLabel, priceBasis }: Pick<ActivityCard, "priceLabel" | "priceBasis">): string =>
  priceBasis ? `${priceLabel} per ${priceBasis}` : priceLabel;

/** "24 reviews" */
export const reviewCount = (n: number) => `${n} ${n === 1 ? "review" : "reviews"}`;

/** "4.8 · 24 reviews", or "No reviews yet". The star is the design's own. */
export const ratingText = ({ rating }: Pick<ActivityCard, "rating">): string =>
  rating ? `${rating.average.toFixed(1)}  ·  ${reviewCount(rating.count)}` : "No reviews yet";

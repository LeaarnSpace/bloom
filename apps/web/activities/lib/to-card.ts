import {
  AGE_BANDS,
  agesLine,
  categoryByName,
  listingCategories,
  datesLine,
  formatPrice,
  LISTING_FORMAT_LABELS,
  nextSession,
  PRICE_ON_REQUEST,
  runLine,
  whenLine,
  type Listing,
  type LocalDate,
  type Provider,
} from "@bloom/core";
import type { ActivityCard } from "./card";
import { storedPicture } from "./pictures";

// Server only (pictures.ts knows where files are kept), so it's apart from
// card.ts, which the browser uses too.

export function toActivityCard(listing: Listing, provider: Provider, today: LocalDate): ActivityCard | undefined {
  const categories = listingCategories(listing).flatMap((name) => categoryByName(name) ?? []);
  const category = categories[0];
  if (!category) return undefined;
  return {
    id: listing.id,
    title: listing.title,
    category: category.slug,
    categories: categories.map((c) => c.slug),
    eyebrow: [category.short, listing.tags?.[0]].filter(Boolean).join(" · "),
    tags: listing.tags ?? [],
    provider: { slug: provider.slug, name: provider.name, logo: storedPicture(provider.logo) },
    place: listing.format === "online" ? "Online" : (listing.area ?? listing.city),
    area: listing.area,
    city: listing.city,
    ageBands: AGE_BANDS.filter((b) => listing.ageBands?.includes(b.id)).map((b) => b.id),
    ages: agesLine(listing),
    format: listing.format,
    formatLabel: listing.format ? LISTING_FORMAT_LABELS[listing.format] : "",
    season: listing.season,
    days: listing.schedule?.kind === "recurring" ? listing.schedule.days : [],
    dates: datesLine(listing, today),
    when: whenLine(listing),
    run: runLine(listing),
    next: nextSession(listing.schedule, today),
    price: listing.price?.amount,
    priceLabel: formatPrice(listing.price, PRICE_ON_REQUEST),
    priceBasis: listing.price && listing.priceBasis,
    rating: listing.rating,
    picture: storedPicture(listing.cover),
    createdAt: listing.createdAt,
  };
}

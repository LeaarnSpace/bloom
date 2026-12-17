import { listingCategories } from "./catalog";
import type { FacetValue, GeoPoint, Listing, ListingQuery, SearchResult } from "./domain";

// What parents can find, and how it is filtered, faceted and sorted. One
// implementation shared by every listing store, so results never depend on
// which database is wired in. Stores pass in their listings; only approved,
// unpaused ones are ever returned.

type Filter = (listing: Listing) => boolean;

function distanceKm(a: GeoPoint, b: GeoPoint): number {
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

function buildFilters(q: ListingQuery): Record<string, Filter> {
  const filters: Record<string, Filter> = {};
  const text = q.text?.trim().toLowerCase();
  if (text) {
    filters.text = (l) =>
      `${l.title} ${l.description} ${listingCategories(l).join(" ")} ${l.city}`.toLowerCase().includes(text);
  }
  if (q.city) filters.city = (l) => l.city === q.city;
  if (q.category) filters.category = (l) => listingCategories(l).includes(q.category!);
  if (q.priceMin !== undefined) filters.priceMin = (l) => (l.price?.amount ?? 0) >= q.priceMin!;
  if (q.priceMax !== undefined) filters.priceMax = (l) => (l.price?.amount ?? 0) <= q.priceMax!;
  if (q.near) {
    const { point, radiusKm } = q.near;
    filters.near = (l) => distanceKm(point, l.location) <= radiusKm;
  }
  return filters;
}

// Facet counts ignore the facet's own filter, so selecting a city still shows the other cities.
function facet(listings: Listing[], filters: Record<string, Filter>, field: "city" | "category"): FacetValue[] {
  const others = Object.entries(filters)
    .filter(([key]) => key !== field)
    .map(([, f]) => f);
  const counts = new Map<string, number>();
  for (const l of listings) {
    if (!others.every((f) => f(l))) continue;
    // A listing counts once in each of its categories.
    for (const value of field === "category" ? listingCategories(l) : [l.city])
      counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return [...counts].map(([value, count]) => ({ value, count })).sort((a, b) => a.value.localeCompare(b.value));
}

function sorter(q: ListingQuery): ((a: Listing, b: Listing) => number) | undefined {
  switch (q.sort) {
    case "newest":
      return (a, b) => b.createdAt.localeCompare(a.createdAt);
    case "price_asc":
      return (a, b) => (a.price?.amount ?? 0) - (b.price?.amount ?? 0);
    case "price_desc":
      return (a, b) => (b.price?.amount ?? 0) - (a.price?.amount ?? 0);
    case "distance":
      if (!q.near) return undefined;
      return (a, b) => distanceKm(q.near!.point, a.location) - distanceKm(q.near!.point, b.location);
    default:
      return undefined;
  }
}

/** Runs a search over `listings` (any status; non-public ones are skipped). */
export function searchListings(listings: Listing[], q: ListingQuery): SearchResult<Listing> {
  const filters = buildFilters(q);
  // Paused listings stay approved but are hidden from parents.
  const approved = listings.filter((l) => l.status === "approved" && !l.pausedAt);
  const matches = approved.filter((l) => Object.values(filters).every((f) => f(l)));
  const compare = sorter(q);
  if (compare) matches.sort(compare);

  const page = Math.max(1, q.page ?? 1);
  const pageSize = q.pageSize ?? 20;
  return {
    items: matches.slice((page - 1) * pageSize, page * pageSize),
    total: matches.length,
    page,
    pageSize,
    facets: {
      city: facet(approved, filters, "city"),
      category: facet(approved, filters, "category"),
    },
  };
}

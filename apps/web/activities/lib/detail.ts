import { cache } from "react";
import { unstable_cache } from "next/cache";
import { formatNaira, isListingOver, pictureSizeKey, platformToday, type Listing, type Provider } from "@bloom/core";
import { initials, mapsUrl } from "@/site/lib/format";
import { services } from "@/services";
import { ACTIVITIES_TAG, KEEP_SECONDS } from "./cache";
import type { ActivityCard } from "./card";
import { loadActivities } from "./catalogue";
import { contactsFor, type Contacts } from "./contact";
import { storedPicture, type Picture } from "./pictures";
import { toActivityCard } from "./to-card";

// What an activity's and a provider's page show. Built here from the records
// field by field, so nothing private (CAC number, documents, review notes)
// can reach a page.

export interface ProviderCheck {
  title: string;
  note: string;
}

export interface ProviderSummary {
  id: string;
  slug: string;
  name: string;
  description: string;
  initials: string;
  logo?: Picture;
  /** "Gbagada, Lagos" */
  place: string;
  /** Approved by Bloom's team. */
  verified: boolean;
  /** Years of experience, when given. */
  years?: number;
  checks: ProviderCheck[];
  /** Across all their activities. */
  rating?: { average: number; count: number };
}

export interface ActivityPage {
  card: ActivityCard;
  description: string;
  updatedAt: string;
  /** "Physical & Athletic Development" */
  categoryName: string;
  groupSize?: string;
  included: string[];
  /** "Swimwear and towel — bring your own", "Kit: ₦5,000" */
  extras: string[];
  /** Undefined for online and at-home activities. */
  address?: { text: string; map: string };
  provider: ProviderSummary;
  contacts: Contacts;
  /** Its last session has passed. */
  over: boolean;
  /** The photos besides the cover (the card's `picture`). */
  photos: Picture[];
  /** The private store's key for the cover's largest size, for its preview picture (share-picture.ts). */
  coverKey?: string;
  related: ActivityCard[];
}

export interface ProviderPage {
  provider: ProviderSummary;
  contacts: Contacts;
  activities: ActivityCard[];
}

const RELATED = 3;
const keep = { tags: [ACTIVITIES_TAG], revalidate: KEEP_SECONDS };

const findActivity = unstable_cache(
  async (id: string, today: string): Promise<Omit<ActivityPage, "related"> | null> => {
    const listing = await services.listings.getById(id);
    if (!listing || listing.status !== "approved" || listing.pausedAt) return null;
    const [provider, rated] = await Promise.all([
      services.providers.getPublicById(listing.providerId),
      ratedListings(listing.providerId),
    ]);
    const card = provider && toActivityCard(listing, provider, today);
    if (!card) return null;
    const address = listing.format === "venue" ? listing.address : undefined;
    return {
      card,
      description: listing.description,
      updatedAt: listing.updatedAt,
      categoryName: listing.category,
      groupSize: listing.groupSize,
      included: listing.inclusions ?? [],
      extras: (listing.extraCosts ?? []).map(extraLabel),
      address: address ? { text: address, map: mapsUrl(address) } : undefined,
      provider: summary(provider, rated),
      contacts: contactsFor(provider, { title: listing.title, website: listing.websiteUrl }),
      over: isListingOver(listing, today),
      photos: (listing.photos ?? []).flatMap((p) => storedPicture(p) ?? []),
      coverKey: coverKey(listing.cover),
    };
  },
  ["activity-v5"],
  keep,
);

/** null when it's unknown, not approved, paused, or its provider isn't on the site. */
export const loadActivityPage = cache(async (id: string): Promise<ActivityPage | null> => {
  const today = platformToday();
  const [found, all] = await Promise.all([findActivity(id, today), loadActivities(today)]);
  if (!found) return null;
  // Those sharing a category first, then anything else soon.
  const others = all.filter((a) => a.id !== id);
  const same = (a: ActivityCard) => Number(a.categories.some((c) => found.card.categories.includes(c)));
  return { ...found, related: others.sort((a, b) => same(b) - same(a)).slice(0, RELATED) };
});

const findProvider = unstable_cache(
  async (slug: string): Promise<Omit<ProviderPage, "activities"> | null> => {
    const provider = await services.providers.getPublicBySlug(slug);
    // Not before they publish their profile, nor after Bloom turned it down.
    if (!provider?.publishedAt || provider.status === "rejected") return null;
    return {
      provider: summary(provider, await ratedListings(provider.id)),
      contacts: contactsFor(provider),
    };
  },
  ["activity-provider-v1"],
  keep,
);

export const loadProviderPage = cache(async (slug: string): Promise<ProviderPage | null> => {
  const [found, all] = await Promise.all([findProvider(slug), loadActivities(platformToday())]);
  if (!found) return null;
  return { ...found, activities: all.filter((a) => a.provider.slug === slug) };
});

// From the private store, which always has every size (the public bucket has copies).
function coverKey(file: Listing["cover"]): string | undefined {
  const width = file?.sizes?.at(-1);
  return file && width ? pictureSizeKey(file.key, width) : undefined;
}

const ratedListings = async (providerId: string) =>
  (await services.listings.listByProvider(providerId)).filter((l) => l.status === "approved" && l.rating);

function summary(p: Provider, rated: Listing[]): ProviderSummary {
  const count = rated.reduce((n, l) => n + l.rating!.count, 0);
  const verified = p.status === "approved";
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    description: p.description,
    initials: initials(p.name),
    logo: storedPicture(p.logo),
    place: [p.area, p.city].filter(Boolean).join(", "),
    verified,
    years: p.yearsExperience,
    checks: verified ? checksOf(p) : [],
    rating: count
      ? { count, average: rated.reduce((sum, l) => sum + l.rating!.average * l.rating!.count, 0) / count }
      : undefined,
  };
}

// Only what Bloom's team had in front of them when they approved the provider.
function checksOf(p: Provider): ProviderCheck[] {
  return [
    ...(p.cac ? [{ title: "Identity verified", note: "CAC registration submitted and checked" }] : []),
    ...(p.safetyPolicy ? [{ title: "Safety policy shared", note: "Child-safety policy on file with Bloom" }] : []),
    ...(p.qualifications?.length
      ? [{ title: "Qualifications on file", note: p.qualifications.map((q) => q.title).join(", ") }]
      : []),
  ];
}

function extraLabel({ label, amount }: NonNullable<Listing["extraCosts"]>[number]): string {
  return amount.amount > 0 ? `${label}: ${formatNaira(amount.amount)}` : label;
}

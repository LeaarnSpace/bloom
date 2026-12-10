import {
  listingEdited,
  listingPaused,
  listingReviewed,
  listingSubmitted,
  newListing,
  searchListings,
  type Listing,
  type ListingInput,
  type ListingRepository,
  type ListingSearch,
} from "@bloom/core";

/** Which providers are deactivated or hidden from the site (the memory providers). */
export interface ProviderVisibility {
  isHidden(providerId: string): boolean;
  isDeactivated(providerId: string): boolean;
}

const allVisible: ProviderVisibility = { isHidden: () => false, isDeactivated: () => false };

export function createMemoryListings(
  seed: Listing[],
  providers: ProviderVisibility = allVisible,
): ListingRepository & ListingSearch {
  const listings = [...seed];
  // Ids keep counting past removed listings so an id is never reused.
  let nextId = Math.max(0, ...listings.map((l) => Number(l.id.slice(1)) || 0)) + 1;

  function insert(providerId: string, input: ListingInput, status: "draft" | "pending"): Listing {
    const listing = newListing(`l${nextId++}`, providerId, input, status, new Date().toISOString());
    listings.push(listing);
    return listing;
  }

  function replace(id: string, change: (l: Listing) => Listing): Listing | null {
    const i = listings.findIndex((l) => l.id === id);
    if (i === -1) return null;
    listings[i] = change(listings[i]!);
    return listings[i]!;
  }

  return {
    async getById(id) {
      return listings.find((l) => l.id === id) ?? null;
    },

    async listByProvider(providerId) {
      return listings.filter((l) => l.providerId === providerId);
    },

    async listByStatus(status) {
      return listings
        .filter((l) => l.status === status && !providers.isDeactivated(l.providerId))
        .sort((a, b) => a.updatedAt.localeCompare(b.updatedAt));
    },

    async create(providerId, input) {
      return insert(providerId, input, "pending");
    },

    async createDraft(providerId, input) {
      return insert(providerId, input, "draft");
    },

    async update(id, input) {
      return replace(id, (l) => listingEdited(l, input, new Date().toISOString()));
    },

    async submit(id) {
      return replace(id, (l) => listingSubmitted(l, new Date().toISOString()));
    },

    async setPaused(id, paused) {
      return replace(id, (l) => listingPaused(l, paused, new Date().toISOString()));
    },

    async remove(id) {
      const i = listings.findIndex((l) => l.id === id);
      if (i !== -1) listings.splice(i, 1);
    },

    async review(id, decision) {
      return replace(id, (l) => listingReviewed(l, decision));
    },

    async search(q) {
      return searchListings(
        listings.filter((l) => !providers.isHidden(l.providerId)),
        q,
      );
    },
  };
}

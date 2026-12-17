import {
  isInArea,
  listingEdited,
  listingFilesRemoved,
  listingPaused,
  listingReviewed,
  listingSubmitted,
  newListing,
  searchListings,
  type Listing,
  type ListingInput,
  type ListingRepository,
  type ListingSearch,
  type ListingStatus,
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

  const byStatus = (status: ListingStatus) =>
    listings
      .filter((l) => l.status === status && !providers.isDeactivated(l.providerId))
      .sort((a, b) => a.updatedAt.localeCompare(b.updatedAt));

  return {
    async getById(id) {
      return listings.find((l) => l.id === id) ?? null;
    },

    async listByProvider(providerId) {
      return listings.filter((l) => l.providerId === providerId);
    },

    async listByStatus(status) {
      return byStatus(status);
    },

    async listByStatuses(statuses) {
      return [...new Set(statuses)].flatMap(byStatus);
    },

    async countByProvider() {
      const counts = new Map<string, number>();
      for (const l of listings) {
        if (!providers.isDeactivated(l.providerId)) counts.set(l.providerId, (counts.get(l.providerId) ?? 0) + 1);
      }
      return counts;
    },

    async ownersOf(ids) {
      const wanted = new Set(ids);
      return new Map(listings.filter((l) => wanted.has(l.id)).map((l) => [l.id, l.providerId]));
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

    async removeFiles(id) {
      return replace(id, listingFilesRemoved);
    },

    async renameArea(state, from, to) {
      let changed = 0;
      listings.forEach((l, i) => {
        if (!isInArea(l, state, from)) return;
        listings[i] = { ...l, area: to };
        changed++;
      });
      return changed;
    },

    async search(q) {
      return searchListings(
        listings.filter((l) => !providers.isHidden(l.providerId)),
        q,
      );
    },
  };
}

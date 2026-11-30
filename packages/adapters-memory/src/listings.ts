import {
  searchListings,
  type Listing,
  type ListingInput,
  type ListingRepository,
  type ListingSearch,
} from "@bloom/core";

export function createMemoryListings(seed: Listing[]): ListingRepository & ListingSearch {
  const listings = [...seed];
  // Ids keep counting past removed listings so an id is never reused.
  let nextId = Math.max(0, ...listings.map((l) => Number(l.id.slice(1)) || 0)) + 1;

  function insert(providerId: string, input: ListingInput, status: "draft" | "pending"): Listing {
    const now = new Date().toISOString();
    const listing: Listing = { ...input, id: `l${nextId++}`, providerId, status, createdAt: now, updatedAt: now };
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
      return listings.filter((l) => l.status === status).sort((a, b) => a.updatedAt.localeCompare(b.updatedAt));
    },

    async create(providerId, input) {
      return insert(providerId, input, "pending");
    },

    async createDraft(providerId, input) {
      return insert(providerId, input, "draft");
    },

    async update(id, input) {
      return replace(id, (l) => ({
        ...l,
        ...input,
        status: l.status === "draft" ? "draft" : "pending",
        reviewNote: undefined,
        updatedAt: new Date().toISOString(),
      }));
    },

    async submit(id) {
      return replace(id, (l) =>
        l.status === "draft" || l.status === "rejected"
          ? { ...l, status: "pending", reviewNote: undefined, updatedAt: new Date().toISOString() }
          : l,
      );
    },

    async setPaused(id, paused) {
      return replace(id, (l) => ({ ...l, pausedAt: paused ? new Date().toISOString() : undefined }));
    },

    async remove(id) {
      const i = listings.findIndex((l) => l.id === id);
      if (i !== -1) listings.splice(i, 1);
    },

    async review(id, { status, note }) {
      return replace(id, (l) => ({ ...l, status, reviewNote: note }));
    },

    async search(q) {
      return searchListings(listings, q);
    },
  };
}

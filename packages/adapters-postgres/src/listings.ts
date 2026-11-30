import { randomUUID } from "node:crypto";
import { and, asc, eq, isNull } from "drizzle-orm";
import {
  searchListings,
  type Listing,
  type ListingInput,
  type ListingRepository,
  type ListingSearch,
} from "@bloom/core";
import type { Executor } from "./client";
import { listings } from "./schema";

type Row = typeof listings.$inferSelect;

const toListing = (r: Row): Listing => ({
  ...(r.data as Listing),
  id: r.id,
  providerId: r.providerId,
  status: r.status as Listing["status"],
  pausedAt: r.pausedAt?.toISOString(),
  createdAt: r.createdAt.toISOString(),
  updatedAt: r.updatedAt.toISOString(),
});

// The searchable columns and the whole record (undefined fields dropped).
function columns(l: Listing) {
  const { id: _i, providerId: _p, status: _s, pausedAt: _pa, createdAt: _c, updatedAt: _u, ...rest } = l;
  return {
    status: l.status,
    pausedAt: l.pausedAt ? new Date(l.pausedAt) : null,
    updatedAt: new Date(l.updatedAt),
    title: l.title,
    category: l.category,
    city: l.city,
    priceAmount: l.price?.amount ?? null,
    lat: l.location.lat,
    lng: l.location.lng,
    data: JSON.parse(JSON.stringify(rest)) as Record<string, unknown>,
  };
}

export function createPostgresListings(db: Executor): ListingRepository & ListingSearch {
  const one = async (id: string) => (await db.select().from(listings).where(eq(listings.id, id)))[0];

  async function change(id: string, fn: (l: Listing) => Listing): Promise<Listing | null> {
    const row = await one(id);
    if (!row) return null;
    const next = fn(toListing(row));
    await db.update(listings).set(columns(next)).where(eq(listings.id, id));
    return next;
  }

  async function insert(providerId: string, input: ListingInput, status: "draft" | "pending"): Promise<Listing> {
    const now = new Date().toISOString();
    const listing: Listing = { ...input, id: randomUUID(), providerId, status, createdAt: now, updatedAt: now };
    await db.insert(listings).values({ id: listing.id, providerId, createdAt: new Date(now), ...columns(listing) });
    return listing;
  }

  return {
    async getById(id) {
      const row = await one(id);
      return row ? toListing(row) : null;
    },
    async listByProvider(providerId) {
      return (await db.select().from(listings).where(eq(listings.providerId, providerId))).map(toListing);
    },
    async listByStatus(status) {
      return (await db.select().from(listings).where(eq(listings.status, status)).orderBy(asc(listings.updatedAt))).map(
        toListing,
      );
    },
    create: (providerId, input) => insert(providerId, input, "pending"),
    createDraft: (providerId, input) => insert(providerId, input, "draft"),
    update(id, input) {
      return change(id, (l) => ({
        ...l,
        ...input,
        status: l.status === "draft" ? "draft" : "pending",
        reviewNote: undefined,
        updatedAt: new Date().toISOString(),
      }));
    },
    submit(id) {
      return change(id, (l) =>
        l.status === "draft" || l.status === "rejected"
          ? { ...l, status: "pending", reviewNote: undefined, updatedAt: new Date().toISOString() }
          : l,
      );
    },
    setPaused(id, paused) {
      return change(id, (l) => ({ ...l, pausedAt: paused ? new Date().toISOString() : undefined }));
    },
    async remove(id) {
      await db.delete(listings).where(eq(listings.id, id));
    },
    review(id, { status, note }) {
      return change(id, (l) => ({ ...l, status, reviewNote: note }));
    },
    // Only public listings are read, then filtered, faceted and sorted by the
    // shared rules in core. Fine for thousands of listings; past that, the
    // ListingSearch port is where a search engine (e.g. Typesense) plugs in.
    async search(q) {
      const rows = await db
        .select()
        .from(listings)
        .where(and(eq(listings.status, "approved"), isNull(listings.pausedAt)));
      return searchListings(rows.map(toListing), q);
    },
  };
}

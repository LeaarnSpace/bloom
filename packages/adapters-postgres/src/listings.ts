import { randomUUID } from "node:crypto";
import { and, asc, eq, inArray, isNull, sql } from "drizzle-orm";
import {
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
} from "@bloom/core";
import type { Database } from "./client";
import { listings, providers } from "./schema";
import { inStatusOrder, unique } from "./order";
import { onSite } from "./visibility";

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

// Not from deactivated providers (back-office lists).
const notDeactivated = () =>
  sql`not exists (select 1 from ${providers} where ${providers.id} = ${listings.providerId} and ${providers.deletedAt} is not null)`;

export function createPostgresListings(db: Database): ListingRepository & ListingSearch {
  const one = async (id: string) => (await db.select().from(listings).where(eq(listings.id, id)))[0];

  // Read, change and write back inside one transaction with the row locked, so
  // two changes at once can't overwrite each other.
  function change(id: string, fn: (l: Listing) => Listing): Promise<Listing | null> {
    return db.transaction(async (tx) => {
      const [row] = await tx.select().from(listings).where(eq(listings.id, id)).for("update");
      if (!row) return null;
      const next = fn(toListing(row));
      await tx.update(listings).set(columns(next)).where(eq(listings.id, id));
      return next;
    });
  }

  async function insert(providerId: string, input: ListingInput, status: "draft" | "pending"): Promise<Listing> {
    const listing = newListing(randomUUID(), providerId, input, status, new Date().toISOString());
    await db
      .insert(listings)
      .values({ id: listing.id, providerId, createdAt: new Date(listing.createdAt), ...columns(listing) });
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
      return (
        await db
          .select()
          .from(listings)
          .where(and(eq(listings.status, status), notDeactivated()))
          .orderBy(asc(listings.updatedAt))
      ).map(toListing);
    },
    async listByStatuses(statuses) {
      const wanted = unique(statuses);
      if (!wanted.length) return [];
      const rows = await db
        .select()
        .from(listings)
        .where(and(inArray(listings.status, wanted), notDeactivated()))
        .orderBy(asc(listings.updatedAt));
      return inStatusOrder(rows.map(toListing), wanted);
    },
    async countByProvider() {
      const rows = await db
        .select({ providerId: listings.providerId, count: sql<number>`count(*)::int` })
        .from(listings)
        .where(notDeactivated())
        .groupBy(listings.providerId);
      return new Map(rows.map((r) => [r.providerId, r.count]));
    },
    async ownersOf(ids) {
      const wanted = unique(ids);
      if (!wanted.length) return new Map();
      const rows = await db
        .select({ id: listings.id, providerId: listings.providerId })
        .from(listings)
        .where(inArray(listings.id, wanted));
      return new Map(rows.map((r) => [r.id, r.providerId]));
    },
    create: (providerId, input) => insert(providerId, input, "pending"),
    createDraft: (providerId, input) => insert(providerId, input, "draft"),
    update(id, input) {
      return change(id, (l) => listingEdited(l, input, new Date().toISOString()));
    },
    submit(id) {
      return change(id, (l) => listingSubmitted(l, new Date().toISOString()));
    },
    setPaused(id, paused) {
      return change(id, (l) => listingPaused(l, paused, new Date().toISOString()));
    },
    async remove(id) {
      await db.delete(listings).where(eq(listings.id, id));
    },
    review(id, decision) {
      return change(id, (l) => listingReviewed(l, decision));
    },
    removeFiles(id) {
      return change(id, listingFilesRemoved);
    },
    // The area is only inside `data`; the state is the `city` column.
    async renameArea(state, from, to) {
      const rows = await db
        .update(listings)
        .set({ data: sql`jsonb_set(${listings.data}, '{area}', to_jsonb(${to}::text))` })
        .where(and(eq(listings.city, state), sql`lower(${listings.data}->>'area') = lower(${from})`))
        .returning({ id: listings.id });
      return rows.length;
    },
    // Only public listings are read, then filtered, faceted and sorted by the
    // shared rules in core. Fine for thousands of listings; past that, the
    // ListingSearch port is where a search engine (e.g. Typesense) plugs in.
    async search(q) {
      const rows = await db
        .select({ listing: listings })
        .from(listings)
        .innerJoin(providers, eq(providers.id, listings.providerId))
        .where(and(eq(listings.status, "approved"), isNull(listings.pausedAt), onSite()));
      return searchListings(
        rows.map((r) => toListing(r.listing)),
        q,
      );
    },
  };
}

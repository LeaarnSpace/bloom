import type {
  Ad,
  AdInput,
  AdRepository,
  AdServices,
  AdSlot,
  AdStats,
  AdStatus,
  AdTotals,
  FileStorage,
  LocalDate,
  PublicFiles,
} from "@bloom/core";
import { and, asc, desc, eq, gte, lte, sql } from "drizzle-orm";
import type { Database } from "./client";
import { toId } from "./ids";
import { adDailyStats, ads } from "./schema";

type AdRow = typeof ads.$inferSelect;

function toAd(row: AdRow): Ad {
  return {
    id: String(row.id),
    name: row.name,
    advertiser: row.advertiser,
    slot: row.slot as AdSlot,
    imageKey: row.imageKey,
    altText: row.altText,
    linkUrl: row.linkUrl,
    startsOn: row.startsOn,
    endsOn: row.endsOn,
    contactEmail: row.contactEmail ?? undefined,
    notes: row.notes ?? undefined,
    status: row.status as AdStatus,
    reviewNote: row.reviewNote ?? undefined,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    reviewedAt: row.reviewedAt?.toISOString(),
  };
}

const columns = (input: AdInput) => ({
  ...input,
  contactEmail: input.contactEmail ?? null,
  notes: input.notes ?? null,
});

export function createPostgresAds(db: Database): AdRepository {
  const byId = async (id: string, change: Partial<typeof ads.$inferInsert>) => {
    const key = toId(id);
    if (key === null) return null;
    const [row] = await db
      .update(ads)
      .set({ ...change, updatedAt: new Date() })
      .where(eq(ads.id, key))
      .returning();
    return row ? toAd(row) : null;
  };

  return {
    async create(input) {
      const [row] = await db.insert(ads).values(columns(input)).returning();
      return toAd(row!);
    },
    update: (id, input, options) =>
      byId(id, {
        ...columns(input),
        ...(options?.needsReview && { status: "pending", reviewNote: null, reviewedAt: null }),
      }),
    async getById(id) {
      const key = toId(id);
      if (key === null) return null;
      const [row] = await db.select().from(ads).where(eq(ads.id, key));
      return row ? toAd(row) : null;
    },
    async list() {
      return (await db.select().from(ads).orderBy(desc(ads.createdAt))).map(toAd);
    },
    review: (id, decision) =>
      byId(id, { status: decision.status, reviewNote: decision.note ?? null, reviewedAt: new Date() }),
    async setPaused(id, paused) {
      const ad = await this.getById(id);
      // Only an approved ad can be paused, and only a paused one resumed.
      if (!ad || ad.status !== (paused ? "approved" : "paused")) return ad;
      return byId(id, { status: paused ? "paused" : "approved" });
    },
    async delete(id) {
      const key = toId(id);
      if (key === null) return null;
      const [row] = await db.delete(ads).where(eq(ads.id, key)).returning();
      return row ? toAd(row) : null;
    },
    async live(slot, today) {
      const rows = await db
        .select()
        .from(ads)
        .where(and(eq(ads.slot, slot), eq(ads.status, "approved"), lte(ads.startsOn, today), gte(ads.endsOn, today)))
        .orderBy(asc(ads.id));
      return rows.map(toAd);
    },
  };
}

export function createPostgresAdStats(db: Database): AdStats {
  return {
    async record(adId, event, date: LocalDate) {
      const key = toId(adId);
      if (key === null) return;
      const column = event === "impression" ? adDailyStats.impressions : adDailyStats.clicks;
      // One row per ad and day; concurrent bumps are safe (atomic upsert).
      await db
        .insert(adDailyStats)
        .values({ adId: key, day: date, [event === "impression" ? "impressions" : "clicks"]: 1 })
        .onConflictDoUpdate({
          target: [adDailyStats.adId, adDailyStats.day],
          set: { [event === "impression" ? "impressions" : "clicks"]: sql`${column} + 1` },
        });
    },
    async daily(adId) {
      const key = toId(adId);
      if (key === null) return [];
      const rows = await db
        .select()
        .from(adDailyStats)
        .where(eq(adDailyStats.adId, key))
        .orderBy(asc(adDailyStats.day));
      return rows.map((r) => ({ date: r.day, impressions: r.impressions, clicks: r.clicks }));
    },
    async dailyTotals(from, to) {
      const rows = await db
        .select({
          day: adDailyStats.day,
          impressions: sql<number>`sum(${adDailyStats.impressions})::int`,
          clicks: sql<number>`sum(${adDailyStats.clicks})::int`,
        })
        .from(adDailyStats)
        .where(and(gte(adDailyStats.day, from), lte(adDailyStats.day, to)))
        .groupBy(adDailyStats.day)
        .orderBy(asc(adDailyStats.day));
      return rows.map((r) => ({ date: r.day, impressions: r.impressions, clicks: r.clicks }));
    },
    async totals() {
      const rows = await db
        .select({
          adId: adDailyStats.adId,
          impressions: sql<number>`sum(${adDailyStats.impressions})::int`,
          clicks: sql<number>`sum(${adDailyStats.clicks})::int`,
        })
        .from(adDailyStats)
        .groupBy(adDailyStats.adId);
      return Object.fromEntries(
        rows.map((r) => [String(r.adId), { impressions: r.impressions, clicks: r.clicks }]),
      ) as Record<string, AdTotals>;
    },
    async totalsByAd(from, to) {
      const rows = await db
        .select({
          adId: adDailyStats.adId,
          impressions: sql<number>`sum(${adDailyStats.impressions})::int`,
          clicks: sql<number>`sum(${adDailyStats.clicks})::int`,
        })
        .from(adDailyStats)
        .where(and(gte(adDailyStats.day, from), lte(adDailyStats.day, to)))
        .groupBy(adDailyStats.adId);
      return new Map(rows.map((r) => [String(r.adId), { impressions: r.impressions, clicks: r.clicks }]));
    },
  };
}

// Ad records and counts live in Postgres; pictures in the file stores given
// (R2: a private bucket, and a public one behind the CDN).
export function createPostgresAdServices(db: Database, files: FileStorage, publicFiles?: PublicFiles): AdServices {
  return { ads: createPostgresAds(db), adStats: createPostgresAdStats(db), files, publicFiles };
}

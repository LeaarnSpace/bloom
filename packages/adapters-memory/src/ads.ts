import type { Ad, AdDay, AdRepository, AdServices, AdStats, AdTotals, FileStorage, PublicFiles } from "@bloom/core";
import { createMemoryFiles } from "./files";

// Sponsored ads in memory: for local runs without a database, and for tests.
// Behaves like the Postgres adapter (adapters-postgres/src/ads.ts).

function createMemoryAds(ads: Map<string, Ad>, onDelete: (id: string) => void): AdRepository {
  let nextId = Math.max(0, ...[...ads.keys()].map((id) => Number(id) || 0)) + 1;

  const change = (id: string, fields: Partial<Ad>): Ad | null => {
    const ad = ads.get(id);
    if (!ad) return null;
    const changed = { ...ad, ...fields, updatedAt: new Date().toISOString() };
    ads.set(id, changed);
    return changed;
  };

  return {
    async create(input) {
      const now = new Date().toISOString();
      const ad: Ad = { ...input, id: String(nextId++), status: "pending", createdAt: now, updatedAt: now };
      ads.set(ad.id, ad);
      return ad;
    },
    async update(id, input, options) {
      // Spelled out so emptied optional fields are cleared, as in Postgres.
      const fields: Partial<Ad> = { ...input, contactEmail: input.contactEmail, notes: input.notes };
      if (options?.needsReview)
        Object.assign(fields, { status: "pending", reviewNote: undefined, reviewedAt: undefined });
      return change(id, fields);
    },
    async getById(id) {
      return ads.get(id) ?? null;
    },
    async list() {
      return [...ads.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt) || Number(b.id) - Number(a.id));
    },
    async review(id, decision) {
      return change(id, { status: decision.status, reviewNote: decision.note, reviewedAt: new Date().toISOString() });
    },
    async setPaused(id, paused) {
      const ad = ads.get(id) ?? null;
      // Only an approved ad can be paused, and only a paused one resumed.
      if (!ad || ad.status !== (paused ? "approved" : "paused")) return ad;
      return change(id, { status: paused ? "paused" : "approved" });
    },
    async delete(id) {
      const ad = ads.get(id) ?? null;
      ads.delete(id);
      onDelete(id);
      return ad;
    },
    async live(slot, today) {
      return [...ads.values()]
        .filter((a) => a.slot === slot && a.status === "approved" && a.startsOn <= today && a.endsOn >= today)
        .sort((a, b) => Number(a.id) - Number(b.id));
    },
  };
}

// Counts per ad and day, keyed "adId|date".
function createMemoryAdStats(ads: Map<string, Ad>, counts: Map<string, AdDay & { adId: string }>): AdStats {
  const sumByDay = (rows: AdDay[]): AdDay[] => {
    const days = new Map<string, AdDay>();
    for (const { date, impressions, clicks } of rows) {
      const day = days.get(date) ?? { date, impressions: 0, clicks: 0 };
      days.set(date, { date, impressions: day.impressions + impressions, clicks: day.clicks + clicks });
    }
    return [...days.values()].sort((a, b) => a.date.localeCompare(b.date));
  };

  return {
    async record(adId, event, date) {
      // Only for ads that exist (a foreign key in Postgres).
      if (!ads.has(adId)) return;
      const key = `${adId}|${date}`;
      const row = counts.get(key) ?? { adId, date, impressions: 0, clicks: 0 };
      counts.set(
        key,
        event === "impression" ? { ...row, impressions: row.impressions + 1 } : { ...row, clicks: row.clicks + 1 },
      );
    },
    async daily(adId) {
      return sumByDay([...counts.values()].filter((r) => r.adId === adId));
    },
    async dailyTotals(from, to) {
      return sumByDay([...counts.values()].filter((r) => r.date >= from && r.date <= to));
    },
    async totals() {
      const totals: Record<string, AdTotals> = {};
      for (const { adId, impressions, clicks } of counts.values()) {
        const t = totals[adId] ?? { impressions: 0, clicks: 0 };
        totals[adId] = { impressions: t.impressions + impressions, clicks: t.clicks + clicks };
      }
      return totals;
    },
    async totalsByAd(from, to) {
      const totals = new Map<string, AdTotals>();
      for (const { adId, date, impressions, clicks } of counts.values()) {
        if (date < from || date > to) continue;
        const t = totals.get(adId) ?? { impressions: 0, clicks: 0 };
        totals.set(adId, { impressions: t.impressions + impressions, clicks: t.clicks + clicks });
      }
      return totals;
    },
  };
}

export interface MemoryAdOptions {
  ads?: Ad[];
  /** Where ad pictures go; in memory when missing. */
  files?: FileStorage;
  publicFiles?: PublicFiles;
}

/** Ads and their counts in memory. Starts with none: the slot then shows Bloom's own banner. */
export function createMemoryAdServices({ ads = [], files, publicFiles }: MemoryAdOptions = {}): AdServices {
  const byId = new Map(ads.map((ad) => [ad.id, ad]));
  const counts = new Map<string, AdDay & { adId: string }>();
  const dropCounts = (adId: string) => {
    for (const [key, row] of counts) if (row.adId === adId) counts.delete(key);
  };
  return {
    ads: createMemoryAds(byId, dropCounts),
    adStats: createMemoryAdStats(byId, counts),
    files: files ?? createMemoryFiles(),
    publicFiles,
  };
}

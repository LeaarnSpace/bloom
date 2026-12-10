import { and, count, countDistinct, desc, eq, gte, isNull, lt, sql, type SQL } from "drizzle-orm";
import type { AnyPgColumn } from "drizzle-orm/pg-core";
import {
  LISTING_STATUSES,
  PROVIDER_STATUSES,
  EVENT_NAMES,
  eachLocalDate,
  emptyCounts,
  isEventName,
  utcBounds,
  type AnalyticsSink,
  type EventCounts,
  type PlatformOverview,
  type PlatformStats,
  type ProviderStats,
  type ProviderStatsSummary,
  type ReviewEntry,
  type ReviewLog,
} from "@bloom/core";
import type { Executor } from "./client";
import { listings, providers, reviewLog, trackedEvents } from "./schema";

// Every number is worked out in SQL with GROUP BY: one query per figure,
// never one per provider, listing or day. Days are calendar dates in the
// range's zone, so "today" in Lagos is the same day whatever zone the server is in.
const localDay = (at: AnyPgColumn, timeZone: string): SQL<string> =>
  sql<string>`to_char(${at} at time zone ${timeZone}, 'YYYY-MM-DD')`;
// GROUP BY the first select columns by position: repeating the day expression
// would send the zone as a second parameter, which Postgres treats as a
// different expression.
const firstColumns = (n: number) => Array.from({ length: n }, (_, i) => sql.raw(String(i + 1)));

export function createPostgresAnalytics(db: Executor): AnalyticsSink & ProviderStats {
  return {
    async record(batch) {
      if (batch.length === 0) return;
      await db.insert(trackedEvents).values(
        batch.map((e) => ({
          name: e.name,
          providerId: e.providerId,
          listingId: e.listingId ?? null,
          visitorId: e.visitorId,
          at: new Date(e.at),
        })),
      );
    },

    async summary(providerId, range): Promise<ProviderStatsSummary> {
      const { start, end } = utcBounds(range);
      const where = and(
        eq(trackedEvents.providerId, providerId),
        gte(trackedEvents.at, start),
        lt(trackedEvents.at, end),
      );
      const day = localDay(trackedEvents.at, range.timeZone);
      const [totals, perListing, perDay] = await Promise.all([
        db
          .select({ name: trackedEvents.name, n: count(), visitors: countDistinct(trackedEvents.visitorId) })
          .from(trackedEvents)
          .where(where)
          .groupBy(trackedEvents.name),
        db
          .select({ listingId: trackedEvents.listingId, name: trackedEvents.name, n: count() })
          .from(trackedEvents)
          .where(and(where, sql`${trackedEvents.listingId} is not null`))
          .groupBy(trackedEvents.listingId, trackedEvents.name),
        db
          .select({ day, name: trackedEvents.name, n: count() })
          .from(trackedEvents)
          .where(where)
          .groupBy(...firstColumns(2)),
      ]);

      const byListing = new Map<string, EventCounts>();
      for (const r of perListing) {
        if (!isEventName(r.name)) continue;
        const counts = byListing.get(r.listingId!) ?? emptyCounts();
        counts[r.name] = r.n;
        byListing.set(r.listingId!, counts);
      }
      const daily = new Map(eachLocalDate(range).map((d) => [d, emptyCounts()]));
      for (const r of perDay) if (isEventName(r.name)) daily.get(r.day)![r.name] = r.n;

      return {
        providerId,
        range,
        totals: Object.fromEntries(
          EVENT_NAMES.map((name) => {
            const t = totals.find((r) => r.name === name);
            return [name, { count: t?.n ?? 0, uniqueVisitors: t?.visitors ?? 0 }];
          }),
        ) as ProviderStatsSummary["totals"],
        byListing: [...byListing].map(([listingId, counts]) => ({ listingId, counts })),
        daily: [...daily].map(([date, counts]) => ({ date, counts })),
      };
    },
  };
}

export function createPostgresPlatformStats(db: Executor): PlatformStats {
  return {
    async overview(range): Promise<PlatformOverview> {
      const { start, end } = utcBounds(range);
      const providerDay = localDay(providers.createdAt, range.timeZone);
      const listingDay = localDay(listings.createdAt, range.timeZone);
      const eventDay = localDay(trackedEvents.at, range.timeZone);
      const eventsInRange = and(gte(trackedEvents.at, start), lt(trackedEvents.at, end));

      // Deactivated providers and their listings aren't counted (as the memory store).
      const live = isNull(providers.deletedAt);
      const [providerStatuses, listingStatuses, newProviders, newListings, events, visitors] = await Promise.all([
        db.select({ status: providers.status, n: count() }).from(providers).where(live).groupBy(providers.status),
        db
          .select({ status: listings.status, n: count() })
          .from(listings)
          .innerJoin(providers, eq(providers.id, listings.providerId))
          .where(live)
          .groupBy(listings.status),
        db
          .select({ day: providerDay, n: count() })
          .from(providers)
          .where(and(live, gte(providers.createdAt, start), lt(providers.createdAt, end)))
          .groupBy(...firstColumns(1)),
        db
          .select({ day: listingDay, n: count() })
          .from(listings)
          .innerJoin(providers, eq(providers.id, listings.providerId))
          .where(and(live, gte(listings.createdAt, start), lt(listings.createdAt, end)))
          .groupBy(...firstColumns(1)),
        db
          .select({ day: eventDay, name: trackedEvents.name, n: count() })
          .from(trackedEvents)
          .where(eventsInRange)
          .groupBy(...firstColumns(2)),
        db
          .select({ n: countDistinct(trackedEvents.visitorId) })
          .from(trackedEvents)
          .where(eventsInRange),
      ]);

      const days = new Map(
        eachLocalDate(range).map((date) => [date, { date, newProviders: 0, newListings: 0, events: emptyCounts() }]),
      );
      const totals: PlatformOverview["totals"] = {
        newProviders: 0,
        newListings: 0,
        events: emptyCounts(),
        uniqueVisitors: visitors[0]?.n ?? 0,
      };
      for (const r of newProviders) {
        days.get(r.day)!.newProviders = r.n;
        totals.newProviders += r.n;
      }
      for (const r of newListings) {
        days.get(r.day)!.newListings = r.n;
        totals.newListings += r.n;
      }
      for (const r of events) {
        if (!isEventName(r.name)) continue;
        days.get(r.day)!.events[r.name] = r.n;
        totals.events[r.name] += r.n;
      }
      const byStatus = <S extends string>(statuses: readonly S[], rows: { status: string; n: number }[]) =>
        Object.fromEntries(statuses.map((s) => [s, rows.find((r) => r.status === s)?.n ?? 0])) as Record<S, number>;

      return {
        range,
        providersByStatus: byStatus(PROVIDER_STATUSES, providerStatuses),
        listingsByStatus: byStatus(LISTING_STATUSES, listingStatuses),
        totals,
        daily: [...days.values()],
      };
    },
  };
}

export function createPostgresReviewLog(db: Executor): ReviewLog {
  return {
    async record(entry) {
      await db.insert(reviewLog).values({
        subject: entry.subject,
        subjectId: entry.subjectId,
        status: entry.status,
        note: entry.note ?? null,
        reviewerId: entry.reviewerId,
        reviewerLabel: entry.reviewerLabel,
        at: new Date(entry.at),
      });
    },
    async history(subject, subjectId) {
      const rows = await db
        .select()
        .from(reviewLog)
        .where(and(eq(reviewLog.subject, subject), eq(reviewLog.subjectId, subjectId)))
        .orderBy(desc(reviewLog.at));
      return rows.map((r): ReviewEntry => ({
        subject: r.subject as ReviewEntry["subject"],
        subjectId: r.subjectId,
        status: r.status as ReviewEntry["status"],
        ...(r.note && { note: r.note }),
        reviewerId: r.reviewerId,
        reviewerLabel: r.reviewerLabel,
        at: r.at.toISOString(),
      }));
    },
  };
}

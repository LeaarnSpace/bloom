import {
  AGE_BANDS,
  nextOccurrences,
  RESERVED_EVENT_SLUGS,
  slugify,
  type BloomEvent,
  type EventInput,
  type EventQuery,
  type EventReports,
  type EventServices,
  type EventRepository,
  type ReportConcern,
  withTierPrices,
} from "@bloom/core";
import { and, asc, desc, eq, gte, ilike, inArray, isNull, lte, or, sql, type SQL } from "drizzle-orm";
import type { Database } from "./client";
import { eventReports, events } from "./schema";

type EventRow = typeof events.$inferSelect;
type EventInsert = typeof events.$inferInsert;

// "09:00:00" (Postgres time) → "09:00".
const hhmm = (time: string) => time.slice(0, 5);
const orUndefined = <T>(value: T | null): T | undefined => value ?? undefined;

function toEvent(row: EventRow): BloomEvent {
  return {
    id: String(row.id),
    slug: row.slug,
    title: row.title,
    organiserName: row.organiserName,
    type: row.type as BloomEvent["type"],
    genre: orUndefined(row.genre) as BloomEvent["genre"],
    category: orUndefined(row.category) as BloomEvent["category"],
    summary: row.summary,
    description: orUndefined(row.description),
    startDate: row.startDate,
    startTime: hhmm(row.startTime),
    endTime: hhmm(row.endTime),
    timeZone: row.timeZone,
    repeats: row.repeats as BloomEvent["repeats"],
    repeatUntil: orUndefined(row.repeatUntil),
    days: orUndefined(row.days),
    online: row.online,
    venueName: orUndefined(row.venueName),
    venueAddress: orUndefined(row.venueAddress),
    state: orUndefined(row.state),
    area: orUndefined(row.area),
    ageMin: row.ageMin,
    ageMax: row.ageMax,
    price: row.price,
    originalPrice: orUndefined(row.originalPrice),
    priceTiers: orUndefined(row.priceTiers),
    tier: row.tier as BloomEvent["tier"],
    slotsLeft: orUndefined(row.slotsLeft),
    language: orUndefined(row.language),
    attendanceNote: orUndefined(row.attendanceNote),
    whatToBring: row.whatToBring,
    safetyPoints: row.safetyPoints,
    arrivalNotes: orUndefined(row.arrivalNotes),
    notes: orUndefined(row.notes),
    websiteUrl: orUndefined(row.websiteUrl),
    imageUrl: orUndefined(row.imageUrl),
    pageImageUrl: orUndefined(row.pageImageUrl),
    imageCardCrop: orUndefined(row.imageCardCrop),
    imagePageCrop: orUndefined(row.imagePageCrop),
    status: row.status as BloomEvent["status"],
    reviewNote: orUndefined(row.reviewNote),
    source: row.source as BloomEvent["source"],
    sourceUrl: orUndefined(row.sourceUrl),
    submitterEmail: orUndefined(row.submitterEmail),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    reviewedAt: row.reviewedAt?.toISOString(),
  };
}

const escapeLike = (text: string) => text.replace(/[\\%_]/g, "\\$&");

// Conditions on the event itself (not on which day it happens).
function filters(q: EventQuery): SQL[] {
  const where: SQL[] = [eq(events.status, "approved")];

  if (q.text?.trim()) {
    const pattern = `%${escapeLike(q.text.trim())}%`;
    where.push(
      or(
        ilike(events.title, pattern),
        ilike(events.organiserName, pattern),
        ilike(events.summary, pattern),
        ilike(events.area, pattern),
        ilike(events.venueName, pattern),
        ilike(events.venueAddress, pattern),
      )!,
    );
  }

  // An event suits a band when their age ranges overlap.
  const bands = AGE_BANDS.filter((b) => q.ageBands?.includes(b.id));
  if (bands.length) {
    where.push(or(...bands.map((b) => and(lte(events.ageMin, b.max), gte(events.ageMax, b.min))))!);
  }

  if (q.genres?.length) where.push(inArray(events.genre, q.genres));
  if (q.categories?.length) where.push(inArray(events.category, q.categories));
  if (q.types?.length) where.push(inArray(events.type, q.types));

  // Places add up: any chosen area, anywhere in a chosen state, or online.
  const places: SQL[] = [];
  if (q.areas?.length) places.push(inArray(events.area, q.areas));
  if (q.states?.length) places.push(inArray(events.state, q.states));
  if (q.online) places.push(eq(events.online, true));
  if (places.length) where.push(or(...places)!);

  // A tiered event matches when any of its prices is in the range.
  if (q.priceMin !== undefined || q.priceMax !== undefined) {
    const low = q.priceMin ?? 0;
    const high = q.priceMax ?? 2147483647;
    where.push(sql`case when ${events.priceTiers} is null
      then ${events.price} between ${low} and ${high}
      else exists (select 1 from jsonb_array_elements(${events.priceTiers}) as tier
                   where (tier->>'price')::int between ${low} and ${high})
    end`);
  }
  if (q.tier) where.push(eq(events.tier, q.tier));
  return where;
}

// The days each event happens on within the range, worked out in the query:
// one day for a one-off; for a weekly event, every 7th day from its first date
// on or after `from` (skipping whole weeks, not counting up from the start);
// for a daily event, every day from `from` or its start. Each runs to its last
// day or `to`. Used as a lateral join, so no table of dates exists.
function occurrenceDays(db: Database, q: Pick<EventQuery, "from" | "to">) {
  const first = sql`case when ${events.repeats} = 'daily'
    then greatest(${events.startDate}, ${q.from}::date)
    else ${events.startDate} + ((greatest(0, ${q.from}::date - ${events.startDate}) + 6) / 7) * 7 end`;
  const last = sql`case when ${events.repeats} in ('weekly', 'daily')
    then least(coalesce(${events.repeatUntil}, ${q.to}::date), ${q.to}::date)
    else ${events.startDate} end`;
  const step = sql`case when ${events.repeats} = 'daily' then interval '1 day' else interval '7 days' end`;
  return db
    .select({ date: sql<string>`day::date::text`.as("occurs_on") })
    .from(sql`generate_series((${first})::timestamp, (${last})::timestamp, ${step}) as day`)
    .as("days");
}

// Conditions on the day itself: in range, on the asked weekdays, and on one of
// a daily event's own days.
function dayFilters(q: EventQuery, date: SQL.Aliased<string>): SQL[] {
  const weekday = sql<number>`extract(isodow from ${date}::date)::int`;
  const where = [gte(date, q.from), lte(date, q.to), sql`(${events.days} is null or ${weekday} = any(${events.days}))`];
  if (q.weekdays?.length) where.push(inArray(weekday, q.weekdays));
  return where;
}

export function createPostgresEvents(db: Database): EventRepository {
  async function uniqueSlug(title: string, organiserName: string): Promise<string> {
    const base = slugify(title);
    const taken = new Set(
      (
        await db
          .select({ slug: events.slug })
          .from(events)
          .where(ilike(events.slug, `${escapeLike(base)}%`))
      ).map((r) => r.slug),
    );
    for (const reserved of RESERVED_EVENT_SLUGS) taken.add(reserved);
    if (!taken.has(base)) return base;
    // Same title from another organiser: add their name, then a number.
    const withOrganiser = `${base}-${slugify(organiserName)}`;
    if (!taken.has(withOrganiser)) return withOrganiser;
    for (let n = 2; ; n++) if (!taken.has(`${base}-${n}`)) return `${base}-${n}`;
  }

  return {
    async search(q) {
      const days = occurrenceDays(db, q);
      const order =
        q.sort === "price_asc"
          ? [asc(events.price), asc(days.date)]
          : q.sort === "price_desc"
            ? [desc(events.price), asc(days.date)]
            : [asc(days.date)];

      const rows = await db
        .select({
          event: events,
          date: days.date,
          total: sql<number>`(count(*) over())::int`,
        })
        .from(events)
        .crossJoinLateral(days)
        .where(and(...filters(q), ...dayFilters(q, days.date)))
        .orderBy(...order, asc(events.startTime), asc(events.id))
        .limit(q.limit ?? 50)
        .offset(q.offset ?? 0);

      return {
        occurrences: rows.map((r) => ({
          event: toEvent(r.event),
          date: r.date,
        })),
        total: rows[0]?.total ?? 0,
      };
    },

    async upcoming(from) {
      const rows = await db
        .select()
        .from(events)
        .where(
          and(
            eq(events.status, "approved"),
            or(
              gte(events.startDate, from),
              and(
                inArray(events.repeats, ["weekly", "daily"]),
                or(isNull(events.repeatUntil), gte(events.repeatUntil, from)),
              ),
            ),
          ),
        )
        .orderBy(asc(events.id));
      return rows.map(toEvent);
    },

    async datesWithEvents(q) {
      const days = occurrenceDays(db, q);
      const rows = await db
        .selectDistinct({ date: days.date })
        .from(events)
        .crossJoinLateral(days)
        .where(and(...filters(q), ...dayFilters(q, days.date)))
        .orderBy(asc(days.date));
      return rows.map((r) => r.date);
    },

    async getBySlug(slug, from, dates = 4) {
      const [row] = await db
        .select()
        .from(events)
        .where(and(eq(events.slug, slug), eq(events.status, "approved")));
      if (!row) return null;
      const event = toEvent(row);
      return { event, dates: nextOccurrences(event, from, dates) };
    },

    async create(input, origin) {
      const values: EventInsert = {
        ...withTierPrices(input),
        slug: await uniqueSlug(input.title, input.organiserName),
        status: "pending",
        source: origin.source,
        sourceUrl: origin.sourceUrl,
        submitterEmail: origin.submitterEmail,
      };
      const [row] = await db.insert(events).values(values).returning();
      return toEvent(row!);
    },

    async getById(id) {
      const [row] = await db
        .select()
        .from(events)
        .where(eq(events.id, Number(id)));
      return row ? toEvent(row) : null;
    },

    async listByStatus(status) {
      // Oldest first: the review queue is first come, first served.
      const rows = await db
        .select()
        .from(events)
        .where(eq(events.status, status))
        .orderBy(asc(events.createdAt), asc(events.id));
      return rows.map(toEvent);
    },

    async review(id, decision) {
      const now = new Date();
      const [row] = await db
        .update(events)
        .set({
          status: decision.status,
          reviewNote: decision.note ?? null,
          reviewedAt: now,
          updatedAt: now,
        })
        .where(eq(events.id, Number(id)))
        .returning();
      return row ? toEvent(row) : null;
    },

    async update(id, input) {
      // The slug stays, so shared links keep working after a title change.
      const [row] = await db
        .update(events)
        .set({ ...nullable(withTierPrices(input)), updatedAt: new Date() })
        .where(eq(events.id, Number(id)))
        .returning();
      return row ? toEvent(row) : null;
    },

    async remove(id, note) {
      const now = new Date();
      const [row] = await db
        .update(events)
        .set({
          status: "removed",
          reviewNote: note ?? null,
          reviewedAt: now,
          updatedAt: now,
        })
        .where(eq(events.id, Number(id)))
        .returning();
      return row ? toEvent(row) : null;
    },

    async delete(id) {
      // Reports go with it (on delete cascade).
      await db.delete(events).where(eq(events.id, Number(id)));
    },

    async renameArea(state, from, to) {
      const rows = await db
        .update(events)
        .set({ area: to, updatedAt: new Date() })
        .where(and(eq(events.state, state), sql`lower(${events.area}) = lower(${from})`))
        .returning({ id: events.id });
      return rows.length;
    },
  };
}

// What an edit may change: the event's own fields, never the record's (id,
// slug, status, review, source, timestamps), even when handed a whole event.
const RECORD_FIELDS = [
  "id",
  "slug",
  "status",
  "reviewNote",
  "source",
  "sourceUrl",
  "submitterEmail",
  "createdAt",
  "updatedAt",
  "reviewedAt",
] as const;

// An edit clears optional fields that were emptied (undefined would leave the old value).
function nullable(input: EventInput) {
  const optional = [
    "genre",
    "category",
    "description",
    "repeatUntil",
    "days",
    "venueName",
    "venueAddress",
    "state",
    "area",
    "originalPrice",
    "priceTiers",
    "slotsLeft",
    "language",
    "attendanceNote",
    "arrivalNotes",
    "notes",
    "websiteUrl",
    "imageUrl",
    "pageImageUrl",
    "imageCardCrop",
    "imagePageCrop",
  ] as const;
  const values: Record<string, unknown> = { ...input };
  for (const key of RECORD_FIELDS) delete values[key];
  for (const key of optional) values[key] = input[key] ?? null;
  return values as Partial<EventInsert>;
}

export function createPostgresEventReports(db: Database): EventReports {
  return {
    async add({ eventId, concern, details, email, mayContact }) {
      await db.insert(eventReports).values({
        eventId: Number(eventId),
        concern,
        details,
        email,
        mayContact,
      });
    },

    async listForEvent(eventId) {
      const rows = await db
        .select()
        .from(eventReports)
        .where(eq(eventReports.eventId, Number(eventId)))
        .orderBy(desc(eventReports.createdAt), desc(eventReports.id));
      return rows.map((r) => ({
        id: String(r.id),
        eventId: String(r.eventId),
        concern: r.concern as ReportConcern,
        details: r.details,
        email: r.email ?? undefined,
        mayContact: r.mayContact,
        createdAt: r.createdAt.toISOString(),
        resolvedAt: r.resolvedAt?.toISOString(),
      }));
    },

    async openCounts() {
      const rows = await db
        .select({
          eventId: eventReports.eventId,
          open: sql<number>`count(*)::int`,
        })
        .from(eventReports)
        .where(isNull(eventReports.resolvedAt))
        .groupBy(eventReports.eventId);
      return Object.fromEntries(rows.map((r) => [String(r.eventId), r.open]));
    },

    async resolve(reportId) {
      await db
        .update(eventReports)
        .set({ resolvedAt: new Date() })
        .where(and(eq(eventReports.id, Number(reportId)), isNull(eventReports.resolvedAt)));
    },
  };
}

/** Everything the What's on app and the back office need for events. */
export function createPostgresEventServices(db: Database): EventServices {
  return {
    events: createPostgresEvents(db),
    eventReports: createPostgresEventReports(db),
  };
}

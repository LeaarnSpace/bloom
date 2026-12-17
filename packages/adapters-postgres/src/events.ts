import {
  EVENT_CARD_FIELDS,
  EVENT_STATUSES,
  eventSlug,
  nextOccurrences,
  slugify,
  toEventCard,
  type BloomEvent,
  type EventCard,
  type EventInput,
  type EventReports,
  type EventServices,
  type EventOverview,
  type EventRepository,
  type EventStatus,
  type LocalDate,
  type ReportConcern,
  withTierPrices,
} from "@bloom/core";
import { and, asc, desc, eq, gte, ilike, inArray, isNull, or, sql } from "drizzle-orm";
import type { Database } from "./client";
import { toId } from "./ids";
import { inStatusOrder, unique } from "./order";
import { eventReports, events } from "./schema";

type EventRow = typeof events.$inferSelect;
type EventInsert = typeof events.$inferInsert;

// "09:00:00" (Postgres time) → "09:00".
const hhmm = (time: string) => time.slice(0, 5);
const orUndefined = <T>(value: T | null): T | undefined => value ?? undefined;

type CardField = (typeof EVENT_CARD_FIELDS)[number];
type CardRow = Pick<EventRow, CardField>;

// Only the card columns, for reads that build cards (upcomingCards).
const cardColumns = Object.fromEntries(EVENT_CARD_FIELDS.map((key) => [key, events[key]])) as {
  [K in CardField]: (typeof events)[K];
};

function toCard(row: CardRow): EventCard {
  return {
    id: String(row.id),
    slug: row.slug,
    title: row.title,
    organiserName: row.organiserName,
    type: row.type as BloomEvent["type"],
    genre: orUndefined(row.genre) as BloomEvent["genre"],
    category: orUndefined(row.category) as BloomEvent["category"],
    summary: row.summary,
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
    imageUrl: orUndefined(row.imageUrl),
    imageCardCrop: orUndefined(row.imageCardCrop),
  };
}

function toEvent(row: EventRow): BloomEvent {
  return {
    ...toCard(row),
    description: orUndefined(row.description),
    language: orUndefined(row.language),
    attendanceNote: orUndefined(row.attendanceNote),
    whatToBring: row.whatToBring,
    safetyPoints: row.safetyPoints,
    arrivalNotes: orUndefined(row.arrivalNotes),
    notes: orUndefined(row.notes),
    websiteUrl: orUndefined(row.websiteUrl),
    pageImageUrl: orUndefined(row.pageImageUrl),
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

// Approved and still happening on or after `from`: starts on or after it, or repeats past it.
const isUpcoming = (from: LocalDate) =>
  and(
    eq(events.status, "approved"),
    or(
      gte(events.startDate, from),
      and(inArray(events.repeats, ["weekly", "daily"]), or(isNull(events.repeatUntil), gte(events.repeatUntil, from))),
    ),
  );

// Oldest first: the review queue is first come, first served.
const oldestFirst = [asc(events.createdAt), asc(events.id)];

const escapeLike = (text: string) => text.replace(/[\\%_]/g, "\\$&");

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
    // Every candidate starts with the title's slug, so that prefix finds them all.
    return eventSlug(title, organiserName, (slug) => taken.has(slug));
  }

  return {
    async upcoming(from) {
      return (await db.select().from(events).where(isUpcoming(from)).orderBy(asc(events.id))).map(toEvent);
    },

    async upcomingCards(from) {
      const rows = await db.select(cardColumns).from(events).where(isUpcoming(from)).orderBy(asc(events.id));
      return rows.map((r) => toEventCard(toCard(r)));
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
      const key = toId(id);
      if (key === null) return null;
      const [row] = await db.select().from(events).where(eq(events.id, key));
      return row ? toEvent(row) : null;
    },

    async listByStatus(status) {
      const rows = await db
        .select()
        .from(events)
        .where(eq(events.status, status))
        .orderBy(...oldestFirst);
      return rows.map(toEvent);
    },

    async listByStatuses(statuses) {
      const wanted = unique(statuses);
      if (!wanted.length) return [];
      const rows = await db
        .select()
        .from(events)
        .where(inArray(events.status, wanted))
        .orderBy(...oldestFirst);
      return inStatusOrder(rows.map(toEvent), wanted);
    },

    async countByStatus() {
      const rows = await db
        .select({ status: events.status, count: sql<number>`count(*)::int` })
        .from(events)
        .groupBy(events.status);
      const counts = Object.fromEntries(EVENT_STATUSES.map((st) => [st, 0])) as Record<EventStatus, number>;
      for (const r of rows) if (r.status in counts) counts[r.status as EventStatus] = r.count;
      return counts;
    },

    async listOverview() {
      const rows = await db
        .select({
          id: events.id,
          status: events.status,
          createdAt: events.createdAt,
          startDate: events.startDate,
          repeats: events.repeats,
          repeatUntil: events.repeatUntil,
          days: events.days,
        })
        .from(events)
        .orderBy(...oldestFirst);
      return rows.map((r): EventOverview => ({
        id: String(r.id),
        status: r.status as EventStatus,
        createdAt: r.createdAt.toISOString(),
        startDate: r.startDate,
        repeats: r.repeats as EventOverview["repeats"],
        ...(r.repeatUntil !== null && { repeatUntil: r.repeatUntil }),
        ...(r.days !== null && { days: r.days }),
      }));
    },

    async review(id, decision) {
      const key = toId(id);
      if (key === null) return null;
      const now = new Date();
      const [row] = await db
        .update(events)
        .set({
          status: decision.status,
          reviewNote: decision.note ?? null,
          reviewedAt: now,
          updatedAt: now,
        })
        .where(eq(events.id, key))
        .returning();
      return row ? toEvent(row) : null;
    },

    async update(id, input) {
      const key = toId(id);
      if (key === null) return null;
      // The slug stays, so shared links keep working after a title change.
      const [row] = await db
        .update(events)
        .set({ ...nullable(withTierPrices(input)), updatedAt: new Date() })
        .where(eq(events.id, key))
        .returning();
      return row ? toEvent(row) : null;
    },

    async remove(id, note) {
      const key = toId(id);
      if (key === null) return null;
      const now = new Date();
      const [row] = await db
        .update(events)
        .set({
          status: "removed",
          reviewNote: note ?? null,
          reviewedAt: now,
          updatedAt: now,
        })
        .where(eq(events.id, key))
        .returning();
      return row ? toEvent(row) : null;
    },

    async delete(id) {
      // Reports go with it (on delete cascade).
      const key = toId(id);
      if (key !== null) await db.delete(events).where(eq(events.id, key));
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
      const key = toId(eventId);
      if (key === null) return [];
      const rows = await db
        .select()
        .from(eventReports)
        .where(eq(eventReports.eventId, key))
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
      const key = toId(reportId);
      if (key === null) return;
      await db
        .update(eventReports)
        .set({ resolvedAt: new Date() })
        .where(and(eq(eventReports.id, key), isNull(eventReports.resolvedAt)));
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

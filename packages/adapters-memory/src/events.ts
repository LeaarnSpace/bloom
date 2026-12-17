import {
  EVENT_STATUSES,
  nextOccurrences,
  platformToday,
  eventSlug,
  toEventCard,
  withTierPrices,
  type BloomEvent,
  type EventInput,
  type EventReport,
  type EventReports,
  type EventRepository,
  type EventServices,
  type EventStatus,
} from "@bloom/core";
import { seedWhatsOnEvents } from "./events-seed";

// What's on in memory: for local runs without a database, and for tests.
// Behaves like the Postgres adapter (adapters-postgres/src/events.ts). Ids are
// numeric strings, as there.

// The record's own fields, which an edit never changes.
type EventRecord = Omit<BloomEvent, keyof EventInput>;
const recordOf = ({
  id,
  slug,
  status,
  reviewNote,
  source,
  sourceUrl,
  submitterEmail,
  createdAt,
  reviewedAt,
}: BloomEvent) =>
  ({ id, slug, status, reviewNote, source, sourceUrl, submitterEmail, createdAt, reviewedAt }) as EventRecord;

interface Store {
  events: BloomEvent[];
  reports: EventReport[];
}

const oldestFirst = (a: BloomEvent, b: BloomEvent) =>
  a.createdAt.localeCompare(b.createdAt) || Number(a.id) - Number(b.id);

const nextIdAfter = (rows: { id: string }[]) => Math.max(0, ...rows.map((r) => Number(r.id) || 0)) + 1;

function createMemoryEvents(store: Store): EventRepository {
  let nextId = nextIdAfter(store.events);
  const approved = () => store.events.filter((e) => e.status === "approved");
  // Same test as the Postgres query: starts on or after `from`, or repeats past it.
  const upcoming = (from: string) =>
    approved()
      .filter((e) => e.startDate >= from || (e.repeats !== "none" && (!e.repeatUntil || e.repeatUntil >= from)))
      .sort((a, b) => Number(a.id) - Number(b.id));
  // Oldest first: the review queue is first come, first served.
  const byStatus = (status: EventStatus) => store.events.filter((e) => e.status === status).sort(oldestFirst);

  function replace(id: string, change: (e: BloomEvent) => BloomEvent): BloomEvent | null {
    const i = store.events.findIndex((e) => e.id === id);
    if (i === -1) return null;
    return (store.events[i] = change(store.events[i]!));
  }

  // A decision or removal: the status and note, stamped now.
  const decided = (id: string, status: BloomEvent["status"], note?: string) =>
    replace(id, (e) => {
      const now = new Date().toISOString();
      return { ...e, status, reviewNote: note, reviewedAt: now, updatedAt: now };
    });

  return {
    async upcoming(from) {
      return upcoming(from);
    },

    async upcomingCards(from) {
      return upcoming(from).map(toEventCard);
    },

    async getBySlug(slug, from, dates = 4) {
      const event = approved().find((e) => e.slug === slug);
      return event ? { event, dates: nextOccurrences(event, from, dates) } : null;
    },

    async create(input, origin) {
      const now = new Date().toISOString();
      const event: BloomEvent = {
        ...withTierPrices(input),
        id: String(nextId++),
        slug: eventSlug(input.title, input.organiserName, (slug) => store.events.some((e) => e.slug === slug)),
        status: "pending",
        source: origin.source,
        sourceUrl: origin.sourceUrl,
        submitterEmail: origin.submitterEmail,
        createdAt: now,
        updatedAt: now,
      };
      store.events.push(event);
      return event;
    },

    async getById(id) {
      return store.events.find((e) => e.id === id) ?? null;
    },

    async listByStatus(status) {
      return byStatus(status);
    },

    async listByStatuses(statuses) {
      return [...new Set(statuses)].flatMap(byStatus);
    },

    async countByStatus() {
      const counts = Object.fromEntries(EVENT_STATUSES.map((st) => [st, 0])) as Record<EventStatus, number>;
      for (const e of store.events) counts[e.status]++;
      return counts;
    },

    async listOverview() {
      return [...store.events]
        .sort(oldestFirst)
        .map(({ id, status, createdAt, startDate, repeats, repeatUntil, days }) => ({
          id,
          status,
          createdAt,
          startDate,
          repeats,
          ...(repeatUntil !== undefined && { repeatUntil }),
          ...(days !== undefined && { days }),
        }));
    },

    async review(id, decision) {
      return decided(id, decision.status, decision.note);
    },

    async update(id, input) {
      // Only the event's own fields change; the slug stays, so shared links keep working.
      return replace(id, (e) => ({ ...withTierPrices(input), ...recordOf(e), updatedAt: new Date().toISOString() }));
    },

    async remove(id, note) {
      return decided(id, "removed", note);
    },

    async delete(id) {
      store.events = store.events.filter((e) => e.id !== id);
      store.reports = store.reports.filter((r) => r.eventId !== id);
    },

    async renameArea(state, from, to) {
      let changed = 0;
      const now = new Date().toISOString();
      store.events = store.events.map((e) => {
        if (e.state !== state || e.area?.toLowerCase() !== from.toLowerCase()) return e;
        changed++;
        return { ...e, area: to, updatedAt: now };
      });
      return changed;
    },
  };
}

function createMemoryEventReports(store: Store): EventReports {
  let nextId = nextIdAfter(store.reports);

  return {
    async add({ eventId, concern, details, email, mayContact }) {
      // A report must be about an event that exists (a foreign key in Postgres).
      if (!store.events.some((e) => e.id === eventId)) throw new Error(`No event with id ${eventId}`);
      store.reports.push({
        id: String(nextId++),
        eventId,
        concern,
        details,
        email,
        mayContact,
        createdAt: new Date().toISOString(),
      });
    },

    async listForEvent(eventId) {
      return store.reports
        .filter((r) => r.eventId === eventId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || Number(b.id) - Number(a.id));
    },

    async openCounts() {
      const counts: Record<string, number> = {};
      for (const r of store.reports) if (!r.resolvedAt) counts[r.eventId] = (counts[r.eventId] ?? 0) + 1;
      return counts;
    },

    async resolve(reportId) {
      store.reports = store.reports.map((r) =>
        r.id === reportId && !r.resolvedAt ? { ...r, resolvedAt: new Date().toISOString() } : r,
      );
    },
  };
}

/**
 * Events and their reports in memory. Starts with the demo events, dated from
 * today in Lagos (events-seed.ts), unless given others.
 */
export function createMemoryEventServices(seed: BloomEvent[] = seedWhatsOnEvents(platformToday())): EventServices {
  const store: Store = { events: [...seed], reports: [] };
  return { events: createMemoryEvents(store), eventReports: createMemoryEventReports(store) };
}

import {
  addDays,
  EVENT_CARD_FIELDS,
  EVENT_STATUSES,
  hasEnded,
  isoWeekday,
  searchEvents,
  toEventCard,
  type BloomEvent,
  type EventInput,
} from "@bloom/core";
import { describe, expect, it } from "vitest";
import { createMemoryEventServices } from "./events";
import { seedWhatsOnEvents } from "./events-seed";

const TODAY = "2026-12-10"; // a Thursday

const input = (overrides: Partial<EventInput> = {}): EventInput => ({
  title: "Little Splash Saturdays",
  organiserName: "Wavecrest Swim School",
  type: "weekly",
  summary: "Swimming for beginners.",
  startDate: "2026-12-05",
  startTime: "09:00",
  endTime: "10:30",
  timeZone: "Africa/Lagos",
  repeats: "weekly",
  online: false,
  state: "Lagos",
  area: "Lekki",
  ageMin: 5,
  ageMax: 9,
  price: 3_500,
  tier: "free",
  whatToBring: [],
  safetyPoints: [],
  ...overrides,
});

async function withApproved(...inputs: EventInput[]) {
  const services = createMemoryEventServices([]);
  const created: BloomEvent[] = [];
  for (const i of inputs) {
    const event = await services.events.create(i, { source: "backoffice" });
    created.push((await services.events.review(event.id, { status: "approved" }))!);
  }
  return { ...services, created };
}

describe("memory events", () => {
  it("only shows approved events publicly", async () => {
    const { events } = createMemoryEventServices([]);
    const pending = await events.create(input(), { source: "organiser", submitterEmail: "a@example.com" });
    expect(pending).toMatchObject({ status: "pending", slug: "little-splash-saturdays", source: "organiser" });

    expect(await events.upcoming(TODAY)).toEqual([]);
    expect(await events.getBySlug(pending.slug, TODAY)).toBeNull();

    await events.review(pending.id, { status: "approved" });
    expect((await events.upcoming(TODAY)).map((e) => e.id)).toEqual([pending.id]);
    expect((await events.getBySlug(pending.slug, TODAY, 3))?.dates).toEqual(["2026-12-12", "2026-12-19", "2026-12-26"]);

    await events.remove(pending.id, "Cancelled");
    expect(await events.getById(pending.id)).toMatchObject({ status: "removed", reviewNote: "Cancelled" });
    expect(await events.upcoming(TODAY)).toEqual([]);
  });

  it("lists upcoming events: one-offs from today, repeating ones not yet over", async () => {
    const { events, created } = await withApproved(
      input({ title: "Past one-off", repeats: "none", startDate: "2026-12-09" }),
      input({ title: "Today", repeats: "none", startDate: TODAY }),
      input({ title: "Ended weekly", repeatUntil: "2026-12-08" }),
      input({ title: "Open weekly" }),
      input({ title: "Camp", repeats: "daily", startDate: "2026-12-01", repeatUntil: "2026-12-20", days: [1, 2] }),
    );
    expect((await events.upcoming(TODAY)).map((e) => e.title)).toEqual(["Today", "Open weekly", "Camp"]);
    expect(created.map((e) => e.id)).toEqual(["1", "2", "3", "4", "5"]);
  });

  it("keeps a tiered event's price at its cheapest tier", async () => {
    const { created } = await withApproved(
      input({
        price: 99,
        priceTiers: [
          { name: "VIP", price: 12_000, originalPrice: 15_000 },
          { name: "Regular", price: 5_000, originalPrice: 6_000 },
        ],
      }),
    );
    expect(created[0]).toMatchObject({ price: 5_000, originalPrice: 6_000 });
  });

  it("gives every event its own slug, never a reserved one", async () => {
    const { events } = createMemoryEventServices([]);
    const slug = async (i: Partial<EventInput>) => (await events.create(input(i), { source: "backoffice" })).slug;
    expect(await slug({})).toBe("little-splash-saturdays");
    expect(await slug({ organiserName: "Other Pool" })).toBe("little-splash-saturdays-other-pool");
    expect(await slug({ organiserName: "Other Pool" })).toBe("little-splash-saturdays-2");
    expect(await slug({ title: "Sponsored" })).toBe("sponsored-wavecrest-swim-school");
  });

  it("edits only the event's fields, keeping slug and status", async () => {
    const { events, created } = await withApproved(input({ notes: "Bring a towel" }));
    const before = created[0]!;
    const edited = await events.update(before.id, {
      ...before,
      title: "Splash Sundays",
      notes: undefined,
      status: "pending",
    } as EventInput);
    expect(edited).toMatchObject({ title: "Splash Sundays", slug: before.slug, status: "approved", id: before.id });
    expect(edited?.notes).toBeUndefined();
    expect(await events.update("999", input())).toBeNull();
  });

  it("lists by status, oldest first, and renames areas", async () => {
    const { events } = await withApproved(input({ title: "A", area: "yaba" }), input({ title: "B", area: "Yaba" }));
    await events.create(input({ title: "C", area: "Yaba", state: "Oyo" }), { source: "organiser" });
    expect((await events.listByStatus("approved")).map((e) => e.title)).toEqual(["A", "B"]);
    expect((await events.listByStatus("pending")).map((e) => e.title)).toEqual(["C"]);
    expect(await events.renameArea("Lagos", "YABA", "Yaba Central")).toBe(2);
    expect((await events.getById("3"))?.area).toBe("Yaba");
  });

  it("keeps reports per event, and deletes them with it", async () => {
    const { events, eventReports, created } = await withApproved(input(), input({ title: "Other" }));
    const [a, b] = created as [BloomEvent, BloomEvent];
    await eventReports.add({ eventId: a.id, concern: "safety", details: "First", mayContact: false });
    await eventReports.add({
      eventId: a.id,
      concern: "other",
      details: "Second",
      mayContact: true,
      email: "p@example.com",
    });
    await eventReports.add({ eventId: b.id, concern: "wrong_details", details: "Third", mayContact: false });
    await expect(
      eventReports.add({ eventId: "999", concern: "other", details: "", mayContact: false }),
    ).rejects.toThrow();

    const reports = await eventReports.listForEvent(a.id);
    expect(reports.map((r) => r.details)).toEqual(["Second", "First"]);
    expect(await eventReports.openCounts()).toEqual({ [a.id]: 2, [b.id]: 1 });

    await eventReports.resolve(reports[0]!.id);
    expect(await eventReports.openCounts()).toEqual({ [a.id]: 1, [b.id]: 1 });

    await events.delete(a.id);
    expect(await events.getById(a.id)).toBeNull();
    expect(await eventReports.listForEvent(a.id)).toEqual([]);
    expect(await eventReports.openCounts()).toEqual({ [b.id]: 1 });
  });
});

describe("demo What's on events", () => {
  // A few different days, so the dates work whatever day the site runs on.
  const days = ["2026-12-07", "2026-12-10", "2026-12-12", "2026-12-13", "2027-03-01"];

  it.each(days)("always has events this week, this weekend and this month (%s)", async (today) => {
    const { events } = createMemoryEventServices(seedWhatsOnEvents(today));
    const upcoming = await events.upcoming(today);
    const total = (range: { from: string; to: string }) => searchEvents(upcoming, range).total;
    const weekendStart = addDays(today, (6 - isoWeekday(today) + 7) % 7);
    const weekend =
      isoWeekday(today) === 7 ? { from: today, to: today } : { from: weekendStart, to: addDays(weekendStart, 1) };

    expect(total({ from: today, to: today })).toBeGreaterThan(0);
    expect(total({ from: today, to: addDays(today, 6) })).toBeGreaterThan(10);
    expect(total(weekend)).toBeGreaterThan(3);
    expect(upcoming.length).toBeGreaterThanOrEqual(28);
  });

  it("has unique slugs and ids, both cities, online and spotlight events, and some not on the site", () => {
    const seed = seedWhatsOnEvents(TODAY);
    expect(new Set(seed.map((e) => e.slug)).size).toBe(seed.length);
    expect(new Set(seed.map((e) => e.id)).size).toBe(seed.length);

    const live = seed.filter((e) => e.status === "approved" && !hasEnded(e, TODAY));
    expect(live.length).toBeGreaterThanOrEqual(30);
    expect(new Set(live.map((e) => e.state ?? "online"))).toEqual(new Set(["Lagos", "Abuja", "online"]));
    expect(live.filter((e) => e.tier === "spotlight").length).toBeGreaterThanOrEqual(2);
    expect(live.some((e) => e.priceTiers?.some((t) => t.originalPrice))).toBe(true);
    expect(live.some((e) => e.price === 0)).toBe(true);
    expect(new Set(live.map((e) => e.repeats))).toEqual(new Set(["none", "weekly", "daily"]));

    expect(seed.filter((e) => e.status === "approved" && hasEnded(e, TODAY)).length).toBeGreaterThan(0);
    expect(new Set(seed.map((e) => e.status))).toEqual(new Set(["approved", "pending", "rejected", "removed"]));
  });
});

describe("memory events, bulk reads", () => {
  const seeded = () => createMemoryEventServices(seedWhatsOnEvents(TODAY)).events;

  it("gives upcoming events as cards, without the page-only and private fields", async () => {
    const events = seeded();
    const full = await events.upcoming(TODAY);
    const cards = await events.upcomingCards(TODAY);
    expect(cards).toEqual(full.map(toEventCard));
    expect(cards.length).toBeGreaterThan(0);
    for (const card of cards) {
      expect(Object.keys(card).every((k) => (EVENT_CARD_FIELDS as readonly string[]).includes(k))).toBe(true);
      expect(Object.values(card)).not.toContain(undefined);
    }
  });

  it("lists several statuses at once, as one listByStatus each would", async () => {
    const events = seeded();
    const statuses = ["removed", "pending", "approved"] as const;
    const one = (await Promise.all(statuses.map((st) => events.listByStatus(st)))).flat();
    expect(await events.listByStatuses(statuses)).toEqual(one);
    expect(await events.listByStatuses(["pending", "pending"])).toEqual(await events.listByStatus("pending"));
    expect(await events.listByStatuses([])).toEqual([]);
  });

  it("counts every status, and gives an overview of every event oldest first", async () => {
    const events = seeded();
    const all = (await Promise.all(EVENT_STATUSES.map((st) => events.listByStatus(st)))).flat();
    const counts = await events.countByStatus();
    for (const st of EVENT_STATUSES) expect(counts[st]).toBe(all.filter((e) => e.status === st).length);

    const overview = await events.listOverview();
    expect(overview).toHaveLength(all.length);
    const byId = new Map(all.map((e) => [e.id, e]));
    for (const o of overview) {
      const e = byId.get(o.id)!;
      expect(o).toEqual({
        id: e.id,
        status: e.status,
        createdAt: e.createdAt,
        startDate: e.startDate,
        repeats: e.repeats,
        ...(e.repeatUntil && { repeatUntil: e.repeatUntil }),
        ...(e.days && { days: e.days }),
      });
      // Enough to tell past from current.
      expect(hasEnded(o, TODAY)).toBe(hasEnded(e, TODAY));
    }
    const created = overview.map((o) => o.createdAt);
    expect(created).toEqual([...created].sort());
  });

  it("counts zero for statuses with no events", async () => {
    const { events } = createMemoryEventServices([]);
    expect(await events.countByStatus()).toEqual({ pending: 0, approved: 0, rejected: 0, removed: 0 });
    expect(await events.listOverview()).toEqual([]);
  });
});

import { describe, expect, it } from "vitest";
import { daysWithEvents, searchEvents } from "./event-search";
import { datesBetween, nextOccurrences, type BloomEvent } from "./events";

const base: BloomEvent = {
  id: "1",
  slug: "chess",
  title: "Chess club",
  organiserName: "Knights",
  type: "weekly",
  genre: "Games",
  summary: "Learn chess",
  startDate: "2026-11-07", // a Saturday
  startTime: "10:00",
  endTime: "11:00",
  timeZone: "Africa/Lagos",
  repeats: "weekly",
  online: false,
  state: "Lagos",
  area: "Yaba",
  ageMin: 7,
  ageMax: 12,
  price: 0,
  tier: "free",
  whatToBring: [],
  safetyPoints: [],
  status: "approved",
  source: "backoffice",
  createdAt: "2026-11-01T00:00:00Z",
  updatedAt: "2026-11-01T00:00:00Z",
};
const event = (patch: Partial<BloomEvent>): BloomEvent => ({ ...base, ...patch });

describe("datesBetween", () => {
  it("lists every week in the range, up to the last day", () => {
    expect(datesBetween(base, "2026-11-08", "2026-11-30")).toEqual(["2026-11-14", "2026-11-21", "2026-11-28"]);
    expect(datesBetween({ ...base, repeatUntil: "2026-11-21" }, "2026-11-01", "2026-12-31")).toEqual([
      "2026-11-07",
      "2026-11-14",
      "2026-11-21",
    ]);
  });

  it("lists every day of a daily event, or only its chosen days", () => {
    const daily = { ...base, repeats: "daily" as const, startDate: "2026-12-12", repeatUntil: "2026-12-16" };
    expect(datesBetween(daily, "2026-12-01", "2026-12-31")).toEqual([
      "2026-12-12",
      "2026-12-13",
      "2026-12-14",
      "2026-12-15",
      "2026-12-16",
    ]);
    expect(datesBetween(daily, "2026-12-14", "2026-12-15")).toEqual(["2026-12-14", "2026-12-15"]);
    // 12–13 Dec are a weekend.
    expect(datesBetween({ ...daily, days: [1, 2, 3, 4, 5] }, "2026-12-01", "2026-12-31")).toEqual([
      "2026-12-14",
      "2026-12-15",
      "2026-12-16",
    ]);
    expect(nextOccurrences({ ...daily, days: [6, 7] }, "2026-12-14", 3)).toEqual([]);
    expect(nextOccurrences(daily, "2026-12-15", 4)).toEqual(["2026-12-15", "2026-12-16"]);
  });

  it("gives a one-off its day only when in range", () => {
    const once = { ...base, repeats: "none" as const };
    expect(datesBetween(once, "2026-11-07", "2026-11-07")).toEqual(["2026-11-07"]);
    expect(datesBetween(once, "2026-11-08", "2026-11-30")).toEqual([]);
  });
});

describe("searchEvents", () => {
  const events = [
    base,
    event({ id: "2", title: "Art fair", repeats: "none", startDate: "2026-11-10", price: 5000, area: "Ikeja" }),
    event({ id: "3", title: "Coding", online: true, state: undefined, area: undefined, startTime: "09:00" }),
  ];
  const week = { from: "2026-11-07", to: "2026-11-15" };

  it("finds occurrences in date order, earlier start first", () => {
    const { occurrences, total } = searchEvents(events, week);
    expect(total).toBe(5);
    expect(occurrences.map((o) => `${o.event.id}@${o.date}`)).toEqual([
      "3@2026-11-07",
      "1@2026-11-07",
      "2@2026-11-10",
      "3@2026-11-14",
      "1@2026-11-14",
    ]);
  });

  it("filters by text, place, weekday, price and age", () => {
    const ids = (q: Parameters<typeof searchEvents>[1]) => [
      ...new Set(searchEvents(events, q).occurrences.map((o) => o.event.id)),
    ];
    expect(ids({ ...week, text: "ART" })).toEqual(["2"]);
    expect(ids({ ...week, areas: ["Ikeja"], online: true })).toEqual(["3", "2"]);
    expect(ids({ ...week, weekdays: [6, 7] })).toEqual(["3", "1"]);
    expect(ids({ ...week, priceMin: 1 })).toEqual(["2"]);
    expect(ids({ ...week, ageBands: ["13-15"] })).toEqual([]);
    expect(ids({ ...week, sort: "price_desc" })[0]).toBe("2");
  });

  it("matches a tiered event when any of its prices is in the range", () => {
    const tiered = event({
      id: "4",
      price: 5000,
      priceTiers: [
        { name: "Regular", price: 5000 },
        { name: "VIP", price: 15000 },
      ],
    });
    const ids = (q: Parameters<typeof searchEvents>[1]) => [
      ...new Set(searchEvents([tiered], q).occurrences.map((o) => o.event.id)),
    ];
    expect(ids({ ...week, priceMax: 5000 })).toEqual(["4"]);
    expect(ids({ ...week, priceMin: 10000, priceMax: 20000 })).toEqual(["4"]);
    // Between the two tiers: neither price is in range.
    expect(ids({ ...week, priceMin: 6000, priceMax: 10000 })).toEqual([]);
    expect(ids({ ...week, priceMax: 0 })).toEqual([]);
  });

  it("counts everything but returns one page", () => {
    const result = searchEvents(events, { ...week, limit: 2, offset: 1 });
    expect(result.total).toBe(5);
    expect(result.occurrences).toHaveLength(2);
  });

  it("lists the days with something on", () => {
    expect(daysWithEvents(events, week)).toEqual(["2026-11-07", "2026-11-10", "2026-11-14"]);
  });
});

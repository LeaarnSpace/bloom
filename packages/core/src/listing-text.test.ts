import { describe, expect, it } from "vitest";
import type { ListingInput, ListingSchedule } from "./domain";
import { datesLine, isListingOver, nextSession } from "./listing-text";

// 2026-12-16 is a Wednesday.
const today = "2026-12-16";

const weekly = (changes: Partial<Extract<ListingSchedule, { kind: "recurring" }>> = {}): ListingSchedule => ({
  kind: "recurring",
  days: ["tue", "thu"],
  startTime: "16:00",
  endTime: "17:00",
  frequency: "weekly",
  firstSession: "2026-09-15",
  ...changes,
});
const oneOff = (date: string): ListingSchedule => ({ kind: "one_off", date, startTime: "10:00", durationMinutes: 60 });

describe("nextSession", () => {
  it("is a one-off's date until that day has passed", () => {
    expect(nextSession(oneOff("2026-12-19"), today)).toBe("2026-12-19");
    expect(nextSession(oneOff(today), today)).toBe(today);
    expect(nextSession(oneOff("2026-12-15"), today)).toBeUndefined();
  });

  it("is the next of an ongoing class's days, counting today", () => {
    expect(nextSession(weekly(), today)).toBe("2026-12-17");
    expect(nextSession(weekly(), "2026-12-17")).toBe("2026-12-17");
    expect(nextSession(weekly(), "2026-12-18")).toBe("2026-12-22");
  });

  it("stops with the last session of a fixed run", () => {
    const run = weekly({ lastSession: "2026-12-17" });
    expect(nextSession(run, today)).toBe("2026-12-17");
    expect(nextSession(run, "2026-12-18")).toBeUndefined();
    // Still inside the run, but none of its days is left.
    expect(nextSession(weekly({ lastSession: "2026-12-21" }), "2026-12-18")).toBeUndefined();
  });

  it("is the first session of a class that starts later", () => {
    expect(nextSession(weekly({ firstSession: "2027-01-12" }), today)).toBe("2027-01-12");
    // A first date that isn't one of its days: the first day after it that is.
    expect(nextSession(weekly({ firstSession: "2027-01-11" }), today)).toBe("2027-01-12");
  });

  it("is unknown without dates", () => {
    expect(nextSession(undefined, today)).toBeUndefined();
  });
});

describe("isListingOver", () => {
  it("is over only once no session is left", () => {
    expect(isListingOver({ schedule: oneOff("2026-12-15") }, today)).toBe(true);
    expect(isListingOver({ schedule: weekly({ lastSession: "2026-12-10" }) }, today)).toBe(true);
    expect(isListingOver({ schedule: oneOff(today) }, today)).toBe(false);
    expect(isListingOver({ schedule: weekly() }, today)).toBe(false);
    expect(isListingOver({ schedule: weekly({ firstSession: "2027-01-12" }) }, today)).toBe(false);
  });

  it("isn't over without dates", () => {
    expect(isListingOver({}, today)).toBe(false);
  });
});

describe("datesLine for all-year classes", () => {
  const listing = (firstSession: string): ListingInput => ({
    title: "Chess club",
    category: "Cognitive & Academic Enrichment",
    description: "Weekly chess.",
    city: "Lagos",
    location: { lat: 6.5, lng: 3.4 },
    season: "All year",
    schedule: {
      kind: "recurring",
      days: ["sat"],
      startTime: "10:00",
      endTime: "11:00",
      frequency: "weekly",
      firstSession,
    },
  });

  it("says when it starts until the first session", () => {
    expect(datesLine(listing("2027-01-11"), "2026-12-18")).toBe("All year · From 11 Jan 2027");
  });

  it("says ongoing once it has started", () => {
    expect(datesLine(listing("2026-09-05"), "2026-12-18")).toBe("All year · Ongoing");
  });
});

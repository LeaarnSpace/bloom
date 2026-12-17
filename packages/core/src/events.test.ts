import { describe, expect, it } from "vitest";
import { eventFrequency, eventSlug, hasEnded, lastDate, nextOccurrences, slugify } from "./events";

describe("nextOccurrences", () => {
  const weekly = { startDate: "2026-11-07", repeats: "weekly" as const };

  it("starts at the first date on or after `from`", () => {
    expect(nextOccurrences(weekly, "2026-11-01", 2)).toEqual(["2026-11-07", "2026-11-14"]);
    expect(nextOccurrences(weekly, "2026-11-07", 1)).toEqual(["2026-11-07"]);
    expect(nextOccurrences(weekly, "2026-11-08", 2)).toEqual(["2026-11-14", "2026-11-21"]);
  });

  it("stops at repeatUntil", () => {
    expect(nextOccurrences({ ...weekly, repeatUntil: "2026-11-21" }, "2026-11-10", 5)).toEqual([
      "2026-11-14",
      "2026-11-21",
    ]);
  });

  it("gives a one-off its single date, or nothing once it has passed", () => {
    const once = { startDate: "2026-11-07", repeats: "none" as const };
    expect(nextOccurrences(once, "2026-11-07", 3)).toEqual(["2026-11-07"]);
    expect(nextOccurrences(once, "2026-11-08", 3)).toEqual([]);
  });
});

describe("eventSlug", () => {
  it("adds the organiser, then a number, and skips reserved paths", () => {
    const taken = new Set(["swim", "swim-splash"]);
    const isTaken = (slug: string) => taken.has(slug);
    expect(eventSlug("Dance", "Splash", isTaken)).toBe("dance");
    expect(eventSlug("Swim", "Kids Club", isTaken)).toBe("swim-kids-club");
    expect(eventSlug("Swim", "Splash", isTaken)).toBe("swim-2");
    expect(eventSlug("Sponsored", "Splash", isTaken)).toBe("sponsored-splash");
  });
});

describe("slugify", () => {
  it("makes URL-safe slugs", () => {
    expect(slugify("Kids Dance & Movement Jam")).toBe("kids-dance-movement-jam");
    expect(slugify("Yaba Children’s Library")).toBe("yaba-children-s-library");
    expect(slugify("  ")).toBe("event");
  });
});

describe("hasEnded", () => {
  it("ends a one-off the day after it happens", () => {
    const oneOff = { startDate: "2026-12-05", repeats: "none" as const };
    expect(hasEnded(oneOff, "2026-12-05")).toBe(false);
    expect(hasEnded(oneOff, "2026-12-06")).toBe(true);
    expect(lastDate(oneOff)).toBe("2026-12-05");
  });

  it("ends a repeating event after its last day", () => {
    const daily = { startDate: "2026-12-01", repeats: "daily" as const, repeatUntil: "2026-12-10" };
    expect(hasEnded(daily, "2026-12-10")).toBe(false);
    expect(hasEnded(daily, "2026-12-11")).toBe(true);
    expect(lastDate(daily)).toBe("2026-12-10");
  });

  it("ends a weekly event whose last week has gone, even before its end date", () => {
    // Saturdays from 5 Dec, until Wednesday 16 Dec: the last one is the 12th.
    const weekly = { startDate: "2026-12-05", repeats: "weekly" as const, repeatUntil: "2026-12-16" };
    expect(hasEnded(weekly, "2026-12-12")).toBe(false);
    expect(hasEnded(weekly, "2026-12-13")).toBe(true);
  });

  it("never ends a repeating event with no end date", () => {
    const weekly = { startDate: "2020-01-04", repeats: "weekly" as const };
    expect(hasEnded(weekly, "2026-12-09")).toBe(false);
    expect(lastDate(weekly)).toBeUndefined();
  });
});

describe("eventFrequency", () => {
  it("reads how often an event happens from its dates", () => {
    expect(eventFrequency({ repeats: "none" })).toBe("one_off");
    expect(eventFrequency({ repeats: "weekly" })).toBe("weekly");
    expect(eventFrequency({ repeats: "daily", days: [1, 2, 3, 4, 5] })).toBe("weekdays");
    expect(eventFrequency({ repeats: "daily", days: [6, 7] })).toBe("weekends");
    expect(eventFrequency({ repeats: "daily" })).toBe("daily");
    expect(eventFrequency({ repeats: "daily", days: [1, 3, 5] })).toBe("daily");
  });
});

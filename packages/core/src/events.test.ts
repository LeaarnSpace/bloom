import { describe, expect, it } from "vitest";
import { nextOccurrences, slugify } from "./events";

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

describe("slugify", () => {
  it("makes URL-safe slugs", () => {
    expect(slugify("Kids Dance & Movement Jam")).toBe("kids-dance-movement-jam");
    expect(slugify("Yaba Children’s Library")).toBe("yaba-children-s-library");
    expect(slugify("  ")).toBe("event");
  });
});

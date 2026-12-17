import { describe, expect, it } from "vitest";
import { categoryChips, emptyActions } from "./copy";
import { DEFAULT_PARAMS } from "./params";

describe("activities copy", () => {
  it("offers clearing the filters first when something is chosen", () => {
    expect(emptyActions({ ...DEFAULT_PARAMS, areas: ["Yaba"] }).map((a) => [a.label, a.primary])).toEqual([
      ["Clear filters", true],
      ["See all activities", false],
    ]);
    expect(emptyActions(DEFAULT_PARAMS).map((a) => [a.label, a.primary])).toEqual([["See all activities", true]]);
  });

  it("keeps the category being looked at a link, even with nothing in it", () => {
    const chips = categoryChips({ ...DEFAULT_PARAMS, category: "stem" }, []);
    expect(chips[0]).toMatchObject({ label: "All categories", available: true, current: false });
    expect(chips.find((c) => c.key === "stem")).toMatchObject({ available: true, current: true });
    expect(chips.filter((c) => c.available)).toHaveLength(2);
  });
});

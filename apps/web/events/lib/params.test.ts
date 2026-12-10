import { describe, expect, it } from "vitest";
import { activeFilterCount, keptFields, parseParams, toSearch } from "./params";

describe("the default date view", () => {
  it("is this month", () => {
    expect(parseParams({}).view).toBe("month");
    expect(parseParams({ view: "nonsense" }).view).toBe("month");
  });

  it("stays out of the URL; other views go in", () => {
    expect(toSearch(parseParams({}))).toBe("");
    expect(toSearch(parseParams({ view: "week" }))).toBe("?view=week");
  });
});

describe("Filters (n)", () => {
  it("counts every ticked filter, not the search, date view or sort", () => {
    expect(activeFilterCount(parseParams({ q: "chess", view: "week", sort: "price_asc" }))).toBe(0);
    const p = parseParams({ age: "5-6", price: "free", type: "weekly", cat: "STEM", online: "1", min: "5000" });
    expect(activeFilterCount(p)).toBe(6);
  });
});

describe("a filter panel's hidden fields", () => {
  const p = parseParams({ view: "week", q: "swim", age: "5-6", min: "5000", max: "20000", sort: "price_asc" });

  it("keep the choices the panel doesn't show (the other design's price range too)", () => {
    expect(keptFields(p, ["ageBands", "genres", "states", "areas", "online", "prices", "types"])).toEqual([
      ["view", "week"],
      ["q", "swim"],
      ["min", "5000"],
      ["max", "20000"],
      ["sort", "price_asc"],
    ]);
  });

  it("leave out the ones it does", () => {
    expect(keptFields(p, ["ageBands", "priceMin", "priceMax"]).map(([name]) => name)).toEqual(["view", "q", "sort"]);
  });
});

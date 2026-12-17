import { describe, expect, it } from "vitest";
import {
  activeChips,
  clearAllHref,
  clearFiltersHref,
  DEFAULT_PARAMS,
  filterChips,
  href,
  paramsFrom,
  type ActivityParams,
} from "./params";

const read = (address: string) => {
  const { pathname, search } = new URL(address, "https://bloom.ng");
  return paramsFrom(pathname, search);
};

const everything: ActivityParams = {
  category: "stem",
  text: "robots & code",
  ageBands: ["7-9", "10-12"],
  areas: ["Yaba", "Victoria Island"],
  formats: ["venue", "online"],
  seasons: ["All year", "School holidays (August)"],
  days: ["mon", "sat"],
  priceMax: 50_000,
  sort: "price_asc",
};

describe("choices in the address", () => {
  it("come back as they went in", () => {
    expect(read(href(everything))).toEqual(everything);
    expect(href(DEFAULT_PARAMS)).toBe("/activities");
    expect(read("/activities")).toEqual({
      ...DEFAULT_PARAMS,
      category: undefined,
      text: undefined,
      priceMax: undefined,
    });
  });

  it("ignores values it doesn't know", () => {
    const p = read("/activities/nonsense?age=99&format=post&season=Winter&day=xyz&max=-5&sort=best&area=");
    expect(href(p)).toBe("/activities");
  });

  it("clears the filters but keeps the category, search and sort", () => {
    expect(read(clearFiltersHref(everything))).toEqual({
      ...DEFAULT_PARAMS,
      category: "stem",
      text: everything.text,
      sort: "price_asc",
      priceMax: undefined,
    });
    expect(clearAllHref(everything)).toBe("/activities/stem?sort=price_asc");
  });

  it("gives each filter in use a link that takes off only that one", () => {
    const chips = filterChips(everything);
    expect(chips).toHaveLength(11);
    const yaba = chips.find((c) => c.label === "Yaba")!;
    expect(read(yaba.remove)).toEqual({ ...everything, areas: ["Victoria Island"] });
    const price = chips.find((c) => c.label === "Up to ₦50,000")!;
    expect(read(price.remove)).toEqual({ ...everything, priceMax: undefined });
  });

  it("puts the search first among the chips, removable like a filter", () => {
    const [search, ...rest] = activeChips(everything);
    expect(search!.label).toBe("“robots & code”");
    expect(read(search!.remove)).toEqual({ ...everything, text: undefined });
    expect(rest).toEqual(filterChips(everything));
  });
});

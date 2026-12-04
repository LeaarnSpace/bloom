import { describe, expect, it } from "vitest";
import { parseParams, toSearch } from "./params";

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

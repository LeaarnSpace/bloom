import { describe, expect, it } from "vitest";
import { isLocalDate, isNearToday } from "./days";

describe("days", () => {
  const today = "2026-12-16";
  it("only allow days around now", () => {
    expect(["2026-12-15", today, "2026-12-17"].every((d) => isNearToday(d, today))).toBe(true);
    expect(["2026-12-14", "2027-01-01", "x"].some((d) => isNearToday(d, today))).toBe(false);
  });
  it("knows a real day", () => {
    expect(isLocalDate("2026-12-16")).toBe(true);
    expect(isLocalDate("16/12/2026")).toBe(false);
    expect(isLocalDate(undefined)).toBe(false);
  });
});

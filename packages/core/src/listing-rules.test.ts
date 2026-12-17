import { describe, expect, it } from "vitest";
import { LISTING_LIMITS, listingInputErrors, listingScheduleErrors } from "./listing-rules";

describe("listingInputErrors", () => {
  it("skips fields that aren't given", () => {
    expect(listingInputErrors({})).toEqual({});
  });

  it("uses the back office's limits", () => {
    expect(listingInputErrors({ title: "Swim camp" }).title).toBeUndefined();
    expect(listingInputErrors({ title: "ab" }).title).toBe("Enter a title (3–120 characters).");
    expect(listingInputErrors({ title: "x".repeat(121) }).title).toBeDefined();
    expect(listingInputErrors({ description: "x".repeat(2000) }).description).toBeUndefined();
    expect(listingInputErrors({ description: "short" }).description).toBe("Enter a description (10–2,000 characters).");
    const price = (amount: number) => listingInputErrors({ price: { amount, currency: "NGN" } }).price;
    expect(price(LISTING_LIMITS.price.max)).toBeUndefined();
    expect(price(LISTING_LIMITS.price.max + 1)).toBeDefined();
    expect(price(7.5)).toBeDefined();
  });

  it("wants a full web address and an https image", () => {
    expect(listingInputErrors({ websiteUrl: "https://bloom.ng/camp" })).toEqual({});
    expect(listingInputErrors({ websiteUrl: "bloom.ng" }).websiteUrl).toBeDefined();
    expect(listingInputErrors({ imageUrl: "http://bloom.ng/a.jpg" }).imageUrl).toBeDefined();
  });

  it("checks lists and choices", () => {
    expect(listingInputErrors({ tags: ["a", "b", "c", "d", "e", "f"] }).tags).toBe("Use up to 5 tags.");
    expect(listingInputErrors({ category: "Not a category" }).category).toBeDefined();
    expect(listingInputErrors({ categories: ["STEM", "Nope"] }).categories).toBeDefined();
    expect(listingInputErrors({ categories: ["Sensory Needs"] }).categories).toBeUndefined();
    expect(listingInputErrors({ inclusions: ["x".repeat(61)] }).inclusions).toBeDefined();
    expect(
      listingInputErrors({ extraCosts: [{ label: "", amount: { amount: 100, currency: "NGN" } }] }).extraCosts,
    ).toBeDefined();
  });

  it("checks a stored schedule under the schedule's field names", () => {
    const errors = listingInputErrors({
      schedule: { kind: "one_off", date: "2026-12-14", startTime: "9:00", durationMinutes: 60 },
    });
    expect(errors).toEqual({ startTime: "Enter a start time, like 09:30." });
  });
});

describe("listingScheduleErrors", () => {
  it("allows any minute", () => {
    const s = { kind: "recurring", startTime: "09:15", endTime: "10:45" } as const;
    expect(listingScheduleErrors(s)).toEqual({});
  });

  it("checks only what is filled in", () => {
    expect(listingScheduleErrors({ kind: "recurring" })).toEqual({});
    expect(listingScheduleErrors({ kind: "one_off", durationMinutes: 50 })).toEqual({});
  });

  it("catches order and range problems", () => {
    expect(listingScheduleErrors({ kind: "recurring", startTime: "10:00", endTime: "09:00" }).endTime).toBeDefined();
    expect(
      listingScheduleErrors({ kind: "recurring", firstSession: "2026-12-14", lastSession: "2026-12-01" }).lastSession,
    ).toBeDefined();
    expect(listingScheduleErrors({ kind: "recurring", days: [] }).days).toBeDefined();
    expect(listingScheduleErrors({ kind: "one_off", date: "2026-02-31" }).date).toBeDefined();
    expect(listingScheduleErrors({ kind: "one_off", durationMinutes: 24 * 60 + 1 }).durationMinutes).toBeDefined();
  });
});

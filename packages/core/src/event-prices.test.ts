import { describe, expect, it } from "vitest";
import { eventInputErrors } from "./event-rules";
import { eventPrices, isEventImageCrop, priceTiersFromText, withTierPrices, type EventInput } from "./events";

const input: EventInput = {
  title: "Christmas fair",
  organiserName: "Kidz Co",
  type: "one_off",
  summary: "Rides and crafts",
  startDate: "2026-12-14",
  startTime: "10:00",
  endTime: "16:00",
  timeZone: "Africa/Lagos",
  repeats: "none",
  online: false,
  venueAddress: "1 Admiralty Way",
  state: "Lagos",
  ageMin: 3,
  ageMax: 12,
  price: 0,
  tier: "free",
  whatToBring: [],
  safetyPoints: [],
};

describe("withTierPrices", () => {
  it("sets the price to the cheapest tier's, with its usual price", () => {
    const out = withTierPrices({
      price: 0,
      priceTiers: [
        { name: "VIP", price: 15000 },
        { name: "Early bird", price: 4000, originalPrice: 5000 },
        { name: "Family of 4", price: 18000, per: "family" },
      ],
    });
    expect(out.price).toBe(4000);
    expect(out.originalPrice).toBe(5000);
    expect(out.priceTiers).toHaveLength(3);
  });

  it("turns a single tier into the plain price, and drops an empty list", () => {
    expect(withTierPrices({ price: 0, priceTiers: [{ name: "Entry", price: 3000 }] })).toEqual({ price: 3000 });
    expect(withTierPrices({ price: 2000, priceTiers: [] })).toEqual({ price: 2000 });
  });
});

describe("eventPrices", () => {
  it("lists every tier's price, or the one price", () => {
    expect(eventPrices({ price: 2000 })).toEqual([2000]);
    expect(
      eventPrices({
        price: 2000,
        priceTiers: [
          { name: "A", price: 2000 },
          { name: "B", price: 9000 },
        ],
      }),
    ).toEqual([2000, 9000]);
  });
});

describe("price tier checks", () => {
  const tiers = (priceTiers: EventInput["priceTiers"]) =>
    eventInputErrors(withTierPrices({ ...input, priceTiers })).priceTiers;

  it("accepts sensible tiers", () => {
    expect(
      tiers([
        { name: "Regular", price: 5000 },
        { name: "VIP", price: 15000, originalPrice: 20000 },
        { name: "Family of 4", price: 18000, per: "family" },
      ]),
    ).toBeUndefined();
  });

  it("explains what's wrong", () => {
    const two = (b: Partial<{ name: string; price: number; originalPrice: number; per: string }>) =>
      tiers([
        { name: "Regular", price: 5000 },
        { name: "VIP", price: 9000, ...b },
      ]);
    expect(two({ name: " " })).toMatch(/name/);
    expect(two({ name: "regular" })).toMatch(/different name/);
    expect(two({ price: -1 })).toMatch(/naira/);
    expect(two({ originalPrice: 9000 })).toMatch(/usual price/);
    expect(two({ per: "a very long description of who" })).toMatch(/per/);
    expect(tiers(Array.from({ length: 7 }, (_, i) => ({ name: `T${i}`, price: i * 1000 })))).toMatch(/6 prices/);
  });

  it("catches a price out of step with the tiers", () => {
    const e = eventInputErrors({
      ...input,
      price: 100,
      priceTiers: [
        { name: "A", price: 5000 },
        { name: "B", price: 9000 },
      ],
    });
    expect(e.priceTiers).toMatch(/cheapest/);
  });
});

describe("priceTiersFromText", () => {
  it("reads the spreadsheet formats", () => {
    expect(
      priceTiersFromText("Basic: ₦4,500 | Regular: ₦18,000 | Santa Grotto: ₦30,000 | Family of 5: ₦81,000")?.tiers,
    ).toEqual([
      { name: "Basic", price: 4500 },
      { name: "Regular", price: 18000 },
      { name: "Santa Grotto", price: 30000 },
      { name: "Family of 5", price: 81000 },
    ]);
    expect(
      priceTiersFromText(
        "Classic: ₦45,000/day | Crafted: ₦55,000/day | Festive Treats: ₦60,000/day (10% off full block)",
      ),
    ).toEqual({
      tiers: [
        { name: "Classic", price: 45000, per: "day" },
        { name: "Crafted", price: 55000, per: "day" },
        { name: "Festive Treats", price: 60000, per: "day" },
      ],
      notes: ["10% off full block"],
    });
    expect(priceTiersFromText("General:  ₦5000, Santa Grotto Experience  ₦40,000 per child")?.tiers).toEqual([
      { name: "General", price: 5000 },
      { name: "Santa Grotto Experience", price: 40000 },
    ]);
    expect(priceTiersFromText("Kids: free; Adults: ₦2.5k")?.tiers).toEqual([
      { name: "Kids", price: 0 },
      { name: "Adults", price: 2500 },
    ]);
  });

  it("leaves anything else as text", () => {
    expect(priceTiersFromText("Access Fee: ₦3,500, Games are paid for inside.")).toBeUndefined();
    expect(priceTiersFromText("From ₦10,000")).toBeUndefined();
    expect(priceTiersFromText("Free registration on Eventbrite or at gate")).toBeUndefined();
    expect(priceTiersFromText("Mid (₦10k–₦35k)")).toBeUndefined();
  });
});

describe("isEventImageCrop", () => {
  it("accepts areas inside the picture and zoomed-out ones that overlap it", () => {
    expect(isEventImageCrop({ x: 0, y: 0, width: 1000, height: 325 })).toBe(true);
    expect(isEventImageCrop({ x: -1000, y: 0, width: 3000, height: 1000 })).toBe(true);
  });
  it("rejects areas off the picture, too far out, or not whole numbers", () => {
    expect(isEventImageCrop({ x: 1000, y: 0, width: 500, height: 500 })).toBe(false);
    expect(isEventImageCrop({ x: -600, y: 0, width: 500, height: 500 })).toBe(false);
    expect(isEventImageCrop({ x: -20000, y: 0, width: 30000, height: 1000 })).toBe(false);
    expect(isEventImageCrop({ x: 0.5, y: 0, width: 500, height: 500 })).toBe(false);
  });
});

describe("eventInputErrors dates", () => {
  it("accepts real dates", () => {
    expect(eventInputErrors({ ...input, repeats: "daily", repeatUntil: "2026-12-20" })).toEqual({});
  });
  it("turns down dates that don't exist as field errors", () => {
    expect(eventInputErrors({ ...input, startDate: "2026-02-31" })).toEqual({ startDate: "Choose the date." });
    expect(eventInputErrors({ ...input, repeats: "daily", repeatUntil: "2026-12-32" })).toEqual({
      repeatUntil: "Choose the last date.",
    });
  });
});

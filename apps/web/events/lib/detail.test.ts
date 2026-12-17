import { afterEach, describe, expect, it, vi } from "vitest";
import type { BloomEvent } from "@bloom/core";
import { eventDetailModel } from "./detail";

const event = {
  id: "1",
  slug: "little-splash",
  title: "Little Splash",
  organiserName: "Bluewave Swim School",
  type: "weekly",
  repeats: "weekly",
  startDate: "2026-11-07",
  startTime: "09:00",
  endTime: "10:30",
  online: false,
  venueAddress: "14 Pool Lane, Lagos",
  ageMin: 5,
  ageMax: 9,
  price: 3_500,
} as BloomEvent;

describe("eventDetailModel", () => {
  it("prices a single-price event per child", () => {
    const m = eventDetailModel(event);
    expect(m.priceLine).toBe("₦3,500 per child");
    expect(m.priceBox).toEqual({ label: "ENTRY", amount: "₦3,500", per: "per child", discount: undefined });
  });

  it("calls a discounted single price a Bloom discount", () => {
    const m = eventDetailModel({ ...event, originalPrice: 5_000 });
    expect(m.priceBox.label).toBe("BLOOM DISCOUNT");
    expect(m.priceBox.discount).toEqual({ percent: 30, was: "₦5,000", saving: "Save ₦1,500" });
  });

  it("leaves a tiered event's discounts to its tiers", () => {
    const m = eventDetailModel({
      ...event,
      price: 5_000,
      originalPrice: 6_000,
      priceTiers: [
        { name: "Child", price: 5_000, originalPrice: 6_000 },
        { name: "Family", price: 18_000, per: "family" },
      ],
    });
    expect(m.priceBox.label).toBe("ENTRY");
    expect(m.priceBox.discount).toBeUndefined();
    expect(m.priceLine).toBe("From ₦5,000");
  });

  it("says Free without a unit", () => {
    expect(eventDetailModel({ ...event, price: 0 }).priceLine).toBe("Free");
    expect(eventDetailModel({ ...event, price: 0 }).priceBox.per).toBe("");
  });

  it("words online events and weekly sessions", () => {
    const m = eventDetailModel({ ...event, online: true });
    expect(m.place).toEqual({ main: "Online", sub: "The organiser shares the link" });
    expect(m.kind).toBe("session");
  });

  describe("report link", () => {
    afterEach(() => vi.unstubAllEnvs());

    it("emails Bloom about the event", () => {
      vi.stubEnv("CONTACT_EMAIL", "info@bloom.ng");
      expect(eventDetailModel(event).reportHref).toBe(
        "mailto:info@bloom.ng?subject=A%20concern%20about%20Little%20Splash",
      );
    });

    it("is left out without an address", () => {
      vi.stubEnv("CONTACT_EMAIL", "");
      expect(eventDetailModel(event).reportHref).toBeUndefined();
    });
  });
});

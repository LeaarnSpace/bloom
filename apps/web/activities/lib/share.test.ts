import { describe, expect, it } from "vitest";
import type { ActivityCard } from "./card";
import {
  activityImageUrl,
  activityShareDetails,
  categoryHeadline,
  categoryShareHref,
  categoryShareText,
  providerImageUrl,
} from "./share";
import { shareLine } from "@/site/lib/share";

const card = {
  run: "14 – 18 Dec",
  place: "Gbagada",
  city: "Lagos",
  format: "venue",
  priceLabel: "₦45,000",
  priceBasis: "programme",
} as ActivityCard;

describe("a shared activity", () => {
  it("puts dates, location and price in that order, as events do", () => {
    expect(shareLine(activityShareDetails(card))).toBe("14 – 18 Dec · Gbagada, Lagos · ₦45,000 per programme");
  });
  it("doesn't give a city for online activities, and leaves out missing dates", () => {
    expect(shareLine(activityShareDetails({ ...card, run: "", format: "online", place: "Online" }))).toBe(
      "Online · ₦45,000 per programme",
    );
  });
  it("has a new picture address after a change", () => {
    expect(activityImageUrl("l1", "2026-12-16T10:00:00Z")).not.toBe(activityImageUrl("l1", "2026-12-16T11:00:00Z"));
  });
});

describe("a shared provider", () => {
  it("has a new picture address when what the picture shows changes", () => {
    const p = { slug: "kite", name: "Kite", place: "Gbagada, Lagos" };
    expect(providerImageUrl(p)).toBe(providerImageUrl({ ...p }));
    expect(providerImageUrl(p)).not.toBe(providerImageUrl({ ...p, name: "Kite & Co" }));
    expect(providerImageUrl(p)).not.toBe(providerImageUrl({ ...p, place: "Yaba, Lagos" }));
  });
});

describe("a shared category", () => {
  it("counts its activities", () => {
    expect(categoryHeadline(3, "stem")).toBe("There are 3 activities in STEM");
    expect(categoryHeadline(1, "stem")).toBe("There is 1 activity in STEM");
    expect(categoryHeadline(16)).toBe("There are 16 activities for kids");
    expect(categoryHeadline(0, "stem")).toBe("Fun activities for kids in STEM");
  });
  it("links to the category, with the day", () => {
    expect(categoryShareHref("stem", "2026-12-16")).toBe("/activities/stem?d=2026-12-16");
    expect(categoryShareText().title).toBe("Fun activities for kids");
  });
});

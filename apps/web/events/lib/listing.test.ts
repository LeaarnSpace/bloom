import { describe, expect, it } from "vitest";
import type { BloomEvent } from "@bloom/core";
import { toCardEvent, type CardEvent } from "./card-event";
import { buildListing, firstView } from "./listing";
import { DEFAULT_PARAMS } from "./params";

const today = "2026-12-10"; // a Thursday

const event = (id: number, startDate: string): CardEvent => ({
  id: String(id),
  slug: `event-${id}`,
  title: `Event ${id}`,
  organiserName: "Organiser",
  summary: "Summary",
  type: "one_off",
  tier: "free",
  ageMin: 5,
  ageMax: 9,
  online: false,
  state: "Lagos",
  area: "Yaba",
  price: 0,
  startDate,
  startTime: "10:00",
  endTime: "11:00",
  timeZone: "Africa/Lagos",
  repeats: "none",
});

describe("the first view the server sends", () => {
  const events = Array.from({ length: 30 }, (_, i) =>
    event(i + 1, `2026-12-${String(11 + (i % 15)).padStart(2, "0")}`),
  );

  it("is the bare URL's listing with only the first results", () => {
    const layout = { spotlight: 2, step: 12 };
    const full = buildListing(events, DEFAULT_PARAMS, layout, today);
    const first = firstView(events, layout, today);
    expect(first.total).toBe(full.total);
    expect(first.places).toEqual(full.places);
    expect(first.groups.flatMap((g) => g.occurrences)).toHaveLength(12);
    expect(first.groups.flatMap((g) => g.occurrences)).toEqual(full.groups.flatMap((g) => g.occurrences).slice(0, 12));
  });
});

describe("card events", () => {
  it("keep only what cards, filters and search use", () => {
    const full = {
      ...event(1, today),
      description: "Long text",
      submitterEmail: "someone@example.com",
      reviewNote: "Private",
      whatToBring: ["Water"],
      safetyPoints: [],
      status: "approved",
      source: "backoffice",
      createdAt: "2026-11-01T00:00:00Z",
      updatedAt: "2026-11-01T00:00:00Z",
    } as BloomEvent;
    const card = toCardEvent(full);
    expect(card).toEqual(event(1, today));
    expect(card).not.toHaveProperty("submitterEmail");
  });
});

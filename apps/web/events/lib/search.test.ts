import { describe, expect, it } from "vitest";
import type { CardEvent } from "./card-event";
import { busiestAreas, eventMatches, topicMatches } from "./search";

const today = "2026-12-10"; // a Thursday

const event = (id: number, patch: Partial<CardEvent>): CardEvent => ({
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
  startDate: "2026-12-12",
  startTime: "10:00",
  endTime: "11:00",
  timeZone: "Africa/Lagos",
  repeats: "none",
  ...patch,
});

const events = [
  event(1, { title: "Little Splash", area: "Lekki", genre: "Sport" }),
  event(2, { title: "Splash Party", area: "Lekki", genre: "Sport", startDate: "2026-12-14" }),
  event(3, { title: "Story Time", area: "Yaba", genre: "Workshops" }),
  event(4, { title: "Online Chess", online: true, area: undefined, genre: "Games" }),
  // After this month: not in the listing's default view.
  event(5, { title: "Splash Next Year", area: "Ikeja", genre: "Sport", startDate: "2027-02-01" }),
];

describe("the phone search panel's suggestions", () => {
  it("lists the areas with the most events, online ones left out", () => {
    expect(busiestAreas(events)).toEqual(["Lekki", "Ikeja", "Yaba"]);
  });

  it("matches topics by genre name, counting what the listing would show", () => {
    expect(topicMatches(events, "spo", today)).toEqual([{ genre: "Sport", count: 2 }]);
    expect(topicMatches(events, "  ", today)).toEqual([]);
  });

  it("shows the first events a search would show", () => {
    expect(eventMatches(events, "splash", today).map((o) => o.event.id)).toEqual(["1", "2"]);
    expect(eventMatches(events, "", today)).toEqual([]);
  });
});

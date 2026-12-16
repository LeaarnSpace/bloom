import { describe, expect, it } from "vitest";
import type { CardEvent } from "./card-event";
import {
  isNearToday,
  periodEvents,
  periodHref,
  periodOfPath,
  periodOfView,
  periodSearch,
  periodSummary,
  periodText,
} from "./periods";
import { paramsFrom } from "./params";

// Wednesday 16 December 2026.
const today = "2026-12-16";
const base = { genre: "Arts", ageMin: 5, ageMax: 9, online: false, state: "Lagos", price: 0, repeats: "none" };
const event = (id: string, startDate: string, more: object = {}) =>
  ({
    ...base,
    id,
    slug: id,
    title: id,
    startDate,
    startTime: "10:00",
    endTime: "11:00",
    ...more,
  }) as unknown as CardEvent;
const events = [
  event("Wed", today),
  event("Fri", "2026-12-18"),
  event("Sat", "2026-12-19"),
  event("Sun", "2026-12-20", { tier: "spotlight" }),
  event("Next Sat", "2026-12-26"),
  event("Daily", "2026-12-01", { repeats: "daily", repeatUntil: "2026-12-31" }),
];
const names = (period: Parameters<typeof periodEvents>[1], day = today) =>
  periodEvents(events, period, day).map((e) => e.id);

describe("periods", () => {
  it("cover today, the rest of the week, or this weekend only", () => {
    expect(periodText("today", today)).toMatchObject({ title: "What’s on for kids today", range: "Wed 16 Dec" });
    expect(periodText("this-week", today).range).toBe("Wed 16 – Sun 20 Dec");
    expect(periodText("this-weekend", today)).toMatchObject({ when: "this weekend", range: "Sat 19 – Sun 20 Dec" });
    expect(periodText("this-weekend", "2026-12-20").range).toBe("Sun 20 Dec");
  });
  it("list each event once, Spotlight first", () => {
    expect(names("today").sort()).toEqual(["Daily", "Wed"]);
    expect(names("this-week")[0]).toBe("Sun");
    expect(names("this-week").sort()).toEqual(["Daily", "Fri", "Sat", "Sun", "Wed"]);
    expect(names("this-weekend").sort()).toEqual(["Daily", "Sat", "Sun"]);
  });
  it("name a few events", () => {
    expect(periodSummary(events)).toBe("Wed, Fri, Sat and 3 more");
    expect(periodSummary(events.slice(0, 2))).toBe("Wed and Fri");
    expect(periodSummary(events.slice(0, 1))).toBe("Wed");
    expect(periodSummary([])).toContain("New events");
  });
  it("match paths and date views", () => {
    expect(periodOfPath("/events/this-week")).toBe("this-week");
    for (const path of ["/events", "/events/little-splash", "/events/today/x", "/today"])
      expect(periodOfPath(path)).toBeUndefined();
    expect(periodHref("today", today)).toBe("/events/today?d=2026-12-16");
    expect(paramsFrom(new URLSearchParams(periodSearch("this-weekend"))).view).toBe("weekends");
    expect(periodOfView("date", today, today)).toBe("today");
    expect(periodOfView("date", "2026-12-18", today)).toBeUndefined();
    expect(periodOfView("month", undefined, today)).toBeUndefined();
  });
  it("only allow days around now", () => {
    expect(["2026-12-15", today, "2026-12-17"].every((d) => isNearToday(d, today))).toBe(true);
    expect(["2026-12-14", "2027-01-01", "x"].some((d) => isNearToday(d, today))).toBe(false);
  });
});

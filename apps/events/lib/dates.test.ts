import { describe, expect, it } from "vitest";
import { ordinalRange, planView, rangeLabel, timeRange } from "./dates";

// Tuesday 3 November 2026, "today" in the Figma frames.
const today = "2026-11-03";

describe("timeRange", () => {
  it("writes am/pm once when both times share it", () => {
    expect(timeRange("09:00", "10:30")).toBe("9:00 – 10:30am");
    expect(timeRange("16:00", "18:00")).toBe("4:00 – 6:00pm");
    expect(timeRange("11:00", "13:00")).toBe("11:00am – 1:00pm");
  });
});

describe("rangeLabel", () => {
  it("names the month once within a month", () => {
    expect(rangeLabel("2026-11-07", "2026-11-13")).toBe("Sat 7 – Fri 13 Nov");
    expect(rangeLabel("2026-11-30", "2026-12-06")).toBe("Mon 30 Nov – Sun 6 Dec");
    expect(rangeLabel("2026-11-30", "2026-11-30")).toBe("Mon 30 Nov");
  });
});

describe("planView", () => {
  it("week runs from today to Sunday, one heading a day", () => {
    const plan = planView("week", today);
    expect([plan.from, plan.to]).toEqual(["2026-11-03", "2026-11-08"]);
    expect(plan.groups[0]!.title).toBe("Today · Tuesday, 3 Nov");
    expect(plan.groups[2]!.title).toBe("Thursday, 5 Nov");
    expect(plan.next).toEqual({ label: "Show next week", view: "week", from: "2026-11-09" });
    expect(plan.titleEnd).toBe("this week");
  });

  it("a later week starts on its Monday and never before today", () => {
    expect(planView("week", today, "2026-11-09").titleEnd).toBe("next week");
    expect(planView("week", today, "2026-10-01").from).toBe(today);
  });

  it("weekends names this, next and later weekends", () => {
    const plan = planView("weekends", today);
    expect(plan.groups.map((g) => g.title)).toEqual([
      "This weekend",
      "Next weekend",
      "Weekend of 21 November",
      "Weekend of 28 November",
    ]);
    expect(plan.groups[1]!.range).toBe("Sat 14 – Sun 15 Nov");
    expect(plan.weekendsOnly).toBe(true);
    // On a Sunday, this weekend is only today.
    expect(planView("weekends", "2026-11-08").groups[0]).toMatchObject({ from: "2026-11-08", to: "2026-11-08" });
  });

  it("month groups by week to the end of the month", () => {
    const plan = planView("month", "2026-11-11");
    expect(plan.groups.map((g) => [g.title, g.range])).toEqual([
      ["This week", "Wed 11 – Sun 15 Nov"],
      ["Next week", "Mon 16 – Sun 22 Nov"],
      ["Week of 23 November", "Mon 23 – Sun 29 Nov"],
      ["Week of 30 November", "Mon 30 Nov"],
    ]);
    expect(plan.next).toEqual({ label: "Show December events", view: "month", from: "2026-12-01" });
  });
});

describe("ordinalRange", () => {
  it("writes the week as drawn in the warm design", () => {
    expect(ordinalRange("2026-11-24", "2026-11-30")).toBe("24th-30th of November");
    expect(ordinalRange("2026-12-01", "2026-12-03")).toBe("1st-3rd of December");
    expect(ordinalRange("2026-12-11", "2026-12-13")).toBe("11th-13th of December");
    expect(ordinalRange("2026-11-29", "2026-12-02")).toBe("29th of November-2nd of December");
  });
});

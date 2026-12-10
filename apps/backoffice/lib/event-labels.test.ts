import { describe, expect, it } from "vitest";
import type { BloomEvent } from "@bloom/core";
import { parseEventView, splitPast } from "./event-labels";

const event = (id: string, startDate: string, status: BloomEvent["status"]) =>
  ({ id, startDate, repeats: "none", status }) as BloomEvent;

describe("splitPast", () => {
  it("puts every ended event under past, whatever its status", () => {
    const events = [
      event("1", "2026-12-01", "pending"),
      event("2", "2026-12-20", "pending"),
      event("3", "2026-11-01", "approved"),
      event("4", "2026-12-09", "approved"),
      event("5", "2026-10-01", "removed"),
    ];
    const { current, past } = splitPast(events, "2026-12-09");
    expect(current.map((e) => e.id)).toEqual(["2", "4"]);
    expect(past.map((e) => e.id)).toEqual(["1", "3", "5"]);
  });
});

describe("parseEventView", () => {
  it("knows the status tabs, past and all", () => {
    expect(parseEventView("past")).toBe("past");
    expect(parseEventView("all")).toBe("all");
    expect(parseEventView("approved")).toBe("approved");
    expect(parseEventView("expired")).toBeUndefined();
  });
});

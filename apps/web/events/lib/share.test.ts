import { describe, expect, it } from "vitest";
import type { CardEvent } from "./card-event";
import { allDates, shareDetails, shareImageUrl, shareLine, shareLinks, shareMessage } from "./share";

const event = {
  title: "Upbeat Fest & Friends",
  online: false,
  area: "Lekki",
  state: "Lagos",
  price: 4500,
  startDate: "2026-12-12",
  startTime: "09:00",
  endTime: "21:00",
  repeats: "daily",
  repeatUntil: "2027-01-03",
} as CardEvent;

describe("allDates", () => {
  it("gives the run, the weekday or the day", () => {
    expect(allDates(event)).toBe("12 Dec – 3 Jan");
    expect(allDates({ ...event, repeats: "weekly" })).toBe("Every Saturday");
    expect(allDates({ ...event, repeats: "none" })).toBe("Sat 12 Dec");
  });
  it("says how often when a daily event has no end", () => {
    expect(allDates({ ...event, repeatUntil: undefined })).toBe("Daily");
  });
});

describe("what is shared", () => {
  it("puts dates, location and price in that order", () => {
    expect(shareLine(shareDetails(event))).toBe("12 Dec – 3 Jan · Lekki, Lagos · ₦4,500");
    expect(shareMessage(event.title, shareDetails(event, "2026-12-15"))).toBe(
      "Upbeat Fest & Friends\nTue 15 Dec, 9:00am – 9:00pm\nLekki, Lagos\n₦4,500",
    );
  });
  it("leaves out a missing location", () => {
    const nowhere = { ...event, area: undefined, state: undefined, venueName: undefined } as unknown as CardEvent;
    expect(shareLine(shareDetails(nowhere))).toBe("12 Dec – 3 Jan · ₦4,500");
  });
  it("keeps the whole message and link in each app's address", () => {
    const url = "https://bloom.ng/events/upbeat?date=2026-12-15";
    const links = shareLinks("A & B", "A & B\n₦4,500", url);
    expect(new URL(links.whatsapp).searchParams.get("text")).toBe(`A & B\n₦4,500\n${url}`);
    expect(new URL(links.x).searchParams.get("text")).toBe("A & B\n₦4,500");
    expect(new URL(links.x).searchParams.get("url")).toBe(url);
    expect(new URL(links.facebook).searchParams.get("u")).toBe(url);
    for (const link of [links.telegram, links.threads]) {
      expect(new URL(link).searchParams.get("text")).toBe("A & B\n₦4,500");
      expect(new URL(link).searchParams.get("url")).toBe(url);
    }
    expect(new URL(links.messages).searchParams.get("body")).toBe(`A & B\n₦4,500\n${url}`);
    expect(new URL(links.gmail).searchParams.get("su")).toBe("A & B");
    expect(new URL(links.gmail).searchParams.get("body")).toBe(`A & B\n₦4,500\n\n${url}`);
    expect(new URL(links.email).searchParams.get("body")).toBe(`A & B\n₦4,500\n\n${url}`);
  });
  it("gives the picture a new address when the event changes", () => {
    const a = shareImageUrl("upbeat", "2026-12-01T00:00:00Z");
    expect(a).toMatch(/^\/events\/share\/upbeat\?v=\w+$/);
    expect(shareImageUrl("upbeat", "2026-12-02T00:00:00Z")).not.toBe(a);
  });
});

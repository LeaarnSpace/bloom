import { describe, expect, it } from "vitest";
import type { CardEvent } from "./card-event";
import { shareLine, shareLinks } from "@/site/lib/share";
import { allDates, shareDetails, shareImageUrl } from "./share";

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
    expect(shareLine(shareDetails(event, "2026-12-15"))).toBe("Tue 15 Dec, 9:00am – 9:00pm · Lekki, Lagos · ₦4,500");
  });
  it("leaves out a missing location", () => {
    const nowhere = { ...event, area: undefined, state: undefined, venueName: undefined } as unknown as CardEvent;
    expect(shareLine(shareDetails(nowhere))).toBe("12 Dec – 3 Jan · ₦4,500");
  });
  const url = "https://bloom.ng/events/upbeat?date=2026-12-15";
  const links = shareLinks("A & B", ["Tue 15 Dec", "Lekki, Lagos"], url);
  const param = (link: string, name: string) => new URL(link).searchParams.get(name);
  it("sends chat and social apps only the link", () => {
    expect(param(links.whatsapp, "text")).toBe(url);
    expect(param(links.messages, "body")).toBe(url);
    expect(param(links.facebook, "u")).toBe(url);
    for (const link of [links.telegram, links.x, links.threads]) {
      expect([...new URL(link).searchParams]).toEqual([["url", url]]);
    }
  });
  it("writes the details out in emails", () => {
    const text = `A & B\nTue 15 Dec\nLekki, Lagos\n\n${url}`;
    expect(param(links.gmail, "su")).toBe("A & B");
    expect(param(links.gmail, "body")).toBe(text);
    expect(param(links.email, "subject")).toBe("A & B");
    expect(param(links.email, "body")).toBe(text);
  });
  it("gives the picture a new address when the event changes", () => {
    const a = shareImageUrl("upbeat", "2026-12-01T00:00:00Z");
    expect(a).toMatch(/^\/events\/share\/upbeat\?v=\w+$/);
    expect(shareImageUrl("upbeat", "2026-12-02T00:00:00Z")).not.toBe(a);
  });
});

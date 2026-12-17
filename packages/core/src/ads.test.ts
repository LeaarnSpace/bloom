import { describe, expect, it } from "vitest";
import { adInputErrors } from "./ad-rules";
import { adState, clickRate, type AdInput } from "./ads";

const valid: AdInput = {
  name: "Mom & Baby Shop, December",
  advertiser: "Mom & Baby Shop",
  slot: "events_listing",
  imageKey: "k1",
  altText: "Make it easy and fun with us",
  linkUrl: "https://example.com",
  startsOn: "2026-12-01",
  endsOn: "2026-12-31",
};

describe("adState", () => {
  const ad = { status: "approved" as const, startsOn: "2026-12-01", endsOn: "2026-12-31" };
  it("follows the dates once approved", () => {
    expect(adState(ad, "2026-11-30")).toBe("scheduled");
    expect(adState(ad, "2026-12-01")).toBe("live");
    expect(adState(ad, "2026-12-31")).toBe("live");
    expect(adState(ad, "2027-01-01")).toBe("ended");
  });
  it("is the status otherwise", () => {
    expect(adState({ ...ad, status: "paused" }, "2026-12-10")).toBe("paused");
    expect(adState({ ...ad, status: "pending" }, "2026-12-10")).toBe("pending");
  });
});

describe("adInputErrors", () => {
  it("accepts a complete ad", () => expect(adInputErrors(valid)).toEqual({}));
  it("needs an https link, a picture, alt text and dates in order", () => {
    const e = adInputErrors({ ...valid, linkUrl: "http://x.com", imageKey: "", altText: " ", endsOn: "2026-11-01" });
    expect(Object.keys(e).sort()).toEqual(["altText", "endsOn", "image", "linkUrl"]);
  });
  it("turns down dates that don't exist", () => {
    const e = adInputErrors({ ...valid, startsOn: "2026-02-31", endsOn: "2026-13-01" });
    expect(e).toEqual({ startsOn: "Choose the first day.", endsOn: "Choose the last day." });
  });
});

describe("clickRate", () => {
  it("is clicks per hundred views", () => {
    expect(clickRate({ impressions: 1000, clicks: 14 })).toBe("1.4%");
    expect(clickRate({ impressions: 0, clicks: 0 })).toBe("–");
  });
});

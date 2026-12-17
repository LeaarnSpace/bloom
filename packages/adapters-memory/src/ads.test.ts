import type { AdInput } from "@bloom/core";
import { describe, expect, it } from "vitest";
import { createMemoryAdServices } from "./ads";

const input = (overrides: Partial<AdInput> = {}): AdInput => ({
  name: "Mom & Baby Shop, December",
  advertiser: "Mom & Baby Shop",
  slot: "events_listing",
  imageKey: "ads/one",
  altText: "Visit our store",
  linkUrl: "https://example.com/",
  startsOn: "2026-12-01",
  endsOn: "2026-12-31",
  contactEmail: "ads@example.com",
  ...overrides,
});

describe("memory ads", () => {
  it("shows only approved ads within their dates", async () => {
    const { ads } = createMemoryAdServices();
    const ad = await ads.create(input());
    expect(ad).toMatchObject({ id: "1", status: "pending" });
    expect(await ads.live("events_listing", "2026-12-10")).toEqual([]);

    await ads.review(ad.id, { status: "approved" });
    expect((await ads.live("events_listing", "2026-12-10")).map((a) => a.id)).toEqual(["1"]);
    expect(await ads.live("events_listing", "2027-01-01")).toEqual([]);
  });

  it("pauses only approved ads and resumes only paused ones", async () => {
    const { ads } = createMemoryAdServices();
    const ad = await ads.create(input());
    expect((await ads.setPaused(ad.id, true))?.status).toBe("pending");
    await ads.review(ad.id, { status: "approved" });
    expect((await ads.setPaused(ad.id, true))?.status).toBe("paused");
    expect(await ads.live("events_listing", "2026-12-10")).toEqual([]);
    expect((await ads.setPaused(ad.id, false))?.status).toBe("approved");
  });

  it("sends an edited ad back for review when asked, clearing emptied fields", async () => {
    const { ads } = createMemoryAdServices();
    const ad = await ads.create(input());
    await ads.review(ad.id, { status: "approved", note: "Fine" });

    const kept = await ads.update(ad.id, input({ name: "Renamed", contactEmail: undefined }));
    expect(kept).toMatchObject({ name: "Renamed", status: "approved", reviewNote: "Fine" });
    expect(kept?.contactEmail).toBeUndefined();

    const back = await ads.update(ad.id, input({ linkUrl: "https://example.com/new" }), { needsReview: true });
    expect(back).toMatchObject({ status: "pending", reviewNote: undefined, reviewedAt: undefined });
    expect(await ads.update("99", input())).toBeNull();
  });

  it("counts views and clicks per day, and drops them with the ad", async () => {
    const { ads, adStats } = createMemoryAdServices();
    const [a, b] = [await ads.create(input()), await ads.create(input({ name: "Other" }))];
    await adStats.record(a.id, "impression", "2026-12-10");
    await adStats.record(a.id, "impression", "2026-12-10");
    await adStats.record(a.id, "click", "2026-12-10");
    await adStats.record(a.id, "impression", "2026-12-09");
    await adStats.record(b.id, "impression", "2026-12-10");
    await adStats.record("99", "impression", "2026-12-10");

    expect(await adStats.daily(a.id)).toEqual([
      { date: "2026-12-09", impressions: 1, clicks: 0 },
      { date: "2026-12-10", impressions: 2, clicks: 1 },
    ]);
    expect(await adStats.dailyTotals("2026-12-10", "2026-12-10")).toEqual([
      { date: "2026-12-10", impressions: 3, clicks: 1 },
    ]);
    expect(await adStats.totals()).toEqual({
      [a.id]: { impressions: 3, clicks: 1 },
      [b.id]: { impressions: 1, clicks: 0 },
    });

    expect(await adStats.totalsByAd("2026-12-10", "2026-12-31")).toEqual(
      new Map([
        [a.id, { impressions: 2, clicks: 1 }],
        [b.id, { impressions: 1, clicks: 0 }],
      ]),
    );
    expect(await adStats.totalsByAd("2026-12-09", "2026-12-09")).toEqual(
      new Map([[a.id, { impressions: 1, clicks: 0 }]]),
    );
    expect(await adStats.totalsByAd("2026-12-11", "2026-12-31")).toEqual(new Map());

    expect((await ads.delete(a.id))?.id).toBe(a.id);
    expect(await ads.getById(a.id)).toBeNull();
    expect(await adStats.totals()).toEqual({ [b.id]: { impressions: 1, clicks: 0 } });
    expect((await ads.list()).map((x) => x.id)).toEqual([b.id]);
  });
});

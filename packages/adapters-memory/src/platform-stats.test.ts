import { describe, expect, it } from "vitest";
import type { Listing, Provider, TrackedEvent } from "@bloom/core";
import { createMemoryListings } from "./listings";
import { createMemoryPlatformStats } from "./platform-stats";
import { createMemoryProviders } from "./providers";

const provider = (id: string, status: Provider["status"], createdAt: string): Provider => ({
  id,
  slug: id,
  name: id,
  description: "",
  city: "Lagos",
  timeZone: "Africa/Lagos",
  status,
  createdAt,
});

const listing = (id: string, status: Listing["status"], createdAt: string): Listing => ({
  id,
  providerId: "p1",
  title: id,
  description: "",
  category: "STEM",
  city: "Lagos",
  location: { lat: 0, lng: 0 },
  status,
  createdAt,
  updatedAt: createdAt,
});

const event = (name: TrackedEvent["name"], at: string, visitorId = "v1"): TrackedEvent => ({
  name,
  providerId: "p1",
  visitorId,
  at,
});

describe("memory platform stats", () => {
  const range = { from: "2026-11-01", to: "2026-11-02", timeZone: "Africa/Lagos" };

  it("counts statuses in total and new records per Lagos day", async () => {
    const stats = createMemoryPlatformStats({
      providers: createMemoryProviders([
        provider("p1", "approved", "2026-10-01T00:00:00Z"),
        // 23:30 UTC on 31 Oct is 00:30 on 1 Nov in Lagos (UTC+1).
        provider("p2", "pending", "2026-10-31T23:30:00Z"),
        provider("p3", "pending", "2026-11-02T12:00:00Z"),
      ]),
      listings: createMemoryListings([
        listing("l1", "draft", "2026-11-01T10:00:00Z"),
        listing("l2", "approved", "2026-11-03T10:00:00Z"),
      ]),
      events: [
        event("listing_view", "2026-11-01T08:00:00Z"),
        event("listing_view", "2026-11-02T08:00:00Z", "v2"),
        event("contact_click", "2026-11-02T23:30:00Z"), // 3 Nov in Lagos: outside the range
      ],
    });

    const o = await stats.overview(range);
    expect(o.providersByStatus).toEqual({ pending: 2, approved: 1, rejected: 0 });
    expect(o.listingsByStatus).toEqual({ draft: 1, pending: 0, approved: 1, rejected: 0 });
    expect(o.totals.newProviders).toBe(2);
    expect(o.totals.newListings).toBe(1);
    expect(o.totals.events.listing_view).toBe(2);
    expect(o.totals.events.contact_click).toBe(0);
    expect(o.totals.uniqueVisitors).toBe(2);
    expect(o.daily.map((d) => [d.date, d.newProviders, d.events.listing_view])).toEqual([
      ["2026-11-01", 1, 1],
      ["2026-11-02", 1, 1],
    ]);
  });
});

import { describe, expect, it } from "vitest";
import { toTrackedEvents, trackedIds, type ClientEvent } from "./analytics";

const AT = "2026-12-17T10:00:00.000Z";

describe("tracked events", () => {
  const events: ClientEvent[] = [
    { name: "listing_impression", listingId: "l1" },
    { name: "listing_impression", listingId: "l1" },
    { name: "listing_click", listingId: "l2", providerId: "p9" },
    { name: "provider_page_view", providerId: "p1" },
    { name: "provider_page_view", providerId: "p1" },
    { name: "contact_click" },
  ];

  it("names each listing and provider once, a listing event's providerId never", () => {
    expect(trackedIds(events)).toEqual({ listingIds: ["l1", "l2"], providerIds: ["p1"] });
  });

  it("takes the owner from the lookup, never from the client", () => {
    const tracked = toTrackedEvents(
      events,
      {
        listingOwners: new Map([
          ["l1", "p1"],
          ["l2", "p2"],
        ]),
        providers: new Set(["p1"]),
      },
      "v1",
      AT,
    );
    expect(tracked).toEqual([
      { name: "listing_impression", listingId: "l1", providerId: "p1", visitorId: "v1", at: AT },
      { name: "listing_impression", listingId: "l1", providerId: "p1", visitorId: "v1", at: AT },
      { name: "listing_click", listingId: "l2", providerId: "p2", visitorId: "v1", at: AT },
      { name: "provider_page_view", providerId: "p1", visitorId: "v1", at: AT },
      { name: "provider_page_view", providerId: "p1", visitorId: "v1", at: AT },
    ]);
  });

  it("drops events for unknown listings and providers, even with a known providerId", () => {
    const tracked = toTrackedEvents(
      [
        { name: "listing_click", listingId: "gone", providerId: "p1" },
        { name: "provider_page_view", providerId: "gone" },
      ],
      { listingOwners: new Map(), providers: new Set(["p1"]) },
      "v1",
      AT,
    );
    expect(tracked).toEqual([]);
  });
});

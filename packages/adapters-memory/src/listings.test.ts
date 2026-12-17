import { describe, expect, it } from "vitest";
import type { Listing } from "@bloom/core";
import { createMemoryListings } from "./listings";

const listing = (id: string, providerId: string, status: Listing["status"], updatedAt: string): Listing => ({
  id,
  providerId,
  title: id,
  description: "",
  category: "STEM",
  city: "Lagos",
  location: { lat: 0, lng: 0 },
  status,
  createdAt: "2026-11-01T00:00:00.000Z",
  updatedAt,
});

const seed = [
  listing("l1", "p1", "approved", "2026-11-03T00:00:00.000Z"),
  listing("l2", "p1", "pending", "2026-11-02T00:00:00.000Z"),
  listing("l3", "p2", "approved", "2026-11-01T00:00:00.000Z"),
  listing("l4", "gone", "pending", "2026-11-01T00:00:00.000Z"), // from a deactivated provider
  listing("l5", "p2", "draft", "2026-11-04T00:00:00.000Z"),
];

describe("memory listings, bulk reads", () => {
  const listings = () =>
    createMemoryListings(seed, { isHidden: (id) => id === "gone", isDeactivated: (id) => id === "gone" });

  it("gives each existing listing's provider in one call", async () => {
    const owners = await listings().ownersOf(["l1", "l3", "l4", "nope", "l1"]);
    expect(owners).toEqual(
      new Map([
        ["l1", "p1"],
        ["l3", "p2"],
        ["l4", "gone"],
      ]),
    );
    expect(await listings().ownersOf([])).toEqual(new Map());
  });

  it("lists several statuses at once, as one listByStatus each would", async () => {
    const repo = listings();
    const statuses = ["pending", "approved", "draft"] as const;
    const one = (await Promise.all(statuses.map((s) => repo.listByStatus(s)))).flat();
    expect(await repo.listByStatuses(statuses)).toEqual(one);
    expect((await repo.listByStatuses(statuses)).map((l) => l.id)).toEqual(["l2", "l3", "l1", "l5"]);
    expect(await repo.listByStatuses([])).toEqual([]);
  });

  it("counts each provider's listings in one call, as counting every status's listings would", async () => {
    const repo = listings();
    const all = await repo.listByStatuses(["draft", "pending", "approved", "rejected"]);
    const expected = new Map<string, number>();
    for (const l of all) expected.set(l.providerId, (expected.get(l.providerId) ?? 0) + 1);
    expect(await repo.countByProvider()).toEqual(expected);
    expect(await repo.countByProvider()).toEqual(
      new Map([
        ["p1", 2],
        ["p2", 2],
      ]),
    );
  });
});

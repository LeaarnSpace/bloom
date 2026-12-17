import { describe, expect, it } from "vitest";
import type { Provider } from "@bloom/core";
import { createMemoryProviders } from "./providers";

const provider = (id: string, status: Provider["status"], extra: Partial<Provider> = {}): Provider => ({
  id,
  slug: id,
  name: id,
  description: "",
  city: "Lagos",
  timeZone: "Africa/Lagos",
  status,
  createdAt: "2026-11-01T00:00:00.000Z",
  ...extra,
});

const seed = [
  provider("p1", "approved"),
  provider("p2", "pending"),
  provider("p3", "approved", { deletedAt: "2026-11-02T00:00:00.000Z" }),
  provider("p4", "approved"), // hidden by its account
  provider("p5", "rejected"),
];

describe("memory providers, bulk reads", () => {
  const providers = () => createMemoryProviders(seed, (id) => id === "p4");

  it("gets the public providers by id, as getPublicById does one by one", async () => {
    const repo = providers();
    const ids = ["p1", "p2", "p3", "p4", "p1", "nope"];
    const found = await repo.getPublicByIds(ids);
    expect([...found.keys()].sort()).toEqual(["p1", "p2"]);
    for (const id of ids) expect(found.get(id) ?? null).toEqual(await repo.getPublicById(id));
    expect(await repo.getPublicByIds([])).toEqual(new Map());
  });

  it("tells which ids are providers, deactivated and hidden ones too", async () => {
    expect(await providers().existingIds(["p1", "p3", "p4", "nope", "p1"])).toEqual(new Set(["p1", "p3", "p4"]));
    expect(await providers().existingIds([])).toEqual(new Set());
  });

  it("lists several statuses at once, as one listByStatus each would", async () => {
    const repo = providers();
    const statuses = ["rejected", "approved", "pending"] as const;
    const one = (await Promise.all(statuses.map((s) => repo.listByStatus(s)))).flat();
    expect(await repo.listByStatuses(statuses)).toEqual(one);
    expect((await repo.listByStatuses(statuses)).map((p) => p.id)).toEqual(["p5", "p1", "p4", "p2"]);
    expect(await repo.listByStatuses([])).toEqual([]);
  });
});

import { describe, expect, it } from "vitest";
import { createMemoryListings } from "./listings";
import { createMemoryLocations } from "./locations";
import { createMemoryProviders } from "./providers";

describe("memory locations", () => {
  it("starts with the seeded states, in the usual order", async () => {
    const locations = createMemoryLocations();
    expect((await locations.all()).map((l) => l.state)).toEqual([
      "Lagos",
      "Abuja",
      "Rivers",
      "Oyo",
      "Kano",
      "Enugu",
      "Edo",
    ]);
  });

  it("adds areas (and the state's row) once, keeping the saved spelling", async () => {
    const locations = createMemoryLocations();
    expect(await locations.addArea("Ogun", "  Sagamu ")).toBe("Sagamu");
    expect(await locations.addArea("Ogun", "sagamu")).toBe("Sagamu");
    expect(await locations.addArea("Ogun", "Abeokuta")).toBe("Abeokuta");
    const ogun = (await locations.all()).find((l) => l.state === "Ogun");
    expect(ogun?.areas).toEqual(["Abeokuta", "Sagamu"]);
  });

  it("renames and removes areas", async () => {
    const locations = createMemoryLocations([{ state: "Lagos", areas: ["Ikeja", "Yabba"] }]);
    expect(await locations.renameArea("Lagos", "yabba", "Yaba")).toBe(true);
    expect(await locations.renameArea("Lagos", "Nowhere", "Yaba")).toBe(false);
    await locations.removeArea("Lagos", "Ikeja");
    expect((await locations.all())[0]?.areas).toEqual(["Yaba"]);
  });

  it("adds a state with no areas", async () => {
    const locations = createMemoryLocations([]);
    expect(await locations.addState("Kano")).toMatchObject({ state: "Kano", areas: [] });
    await locations.addState("Kano");
    expect(await locations.all()).toHaveLength(1);
  });
});

describe("renaming an area on providers and listings", () => {
  it("renames it in that state only, any capitals, without sending anything for review", async () => {
    const providers = createMemoryProviders([]);
    const lagos = await providers.create({
      name: "A",
      description: "",
      city: "Lagos",
      area: "yabba",
      timeZone: "Africa/Lagos",
    });
    const abuja = await providers.create({
      name: "B",
      description: "",
      city: "Abuja",
      area: "Yabba",
      timeZone: "Africa/Lagos",
    });
    expect(await providers.renameArea("Lagos", "Yabba", "Yaba")).toBe(1);
    expect((await providers.getById(lagos.id))?.area).toBe("Yaba");
    expect((await providers.getById(abuja.id))?.area).toBe("Yabba");

    const listings = createMemoryListings([]);
    const base = { title: "Swim", description: "", category: "Swimming", location: { lat: 0, lng: 0 } };
    const inLagos = await listings.create("p1", { ...base, city: "Lagos", area: "Yabba" });
    await listings.review(inLagos.id, { status: "approved" });
    const elsewhere = await listings.create("p1", { ...base, city: "Abuja", area: "Yabba" });
    expect(await listings.renameArea("Lagos", "yabba", "Yaba")).toBe(1);
    expect(await listings.getById(inLagos.id)).toMatchObject({ area: "Yaba", status: "approved" });
    expect((await listings.getById(elsewhere.id))?.area).toBe("Yabba");
  });
});

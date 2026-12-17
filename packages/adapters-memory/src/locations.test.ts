import { describe, expect, it } from "vitest";
import { createMemoryLocations } from "./locations";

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

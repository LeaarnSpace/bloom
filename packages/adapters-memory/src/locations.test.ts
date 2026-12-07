import { describe, expect, it } from "vitest";
import { createMemoryLocations } from "./locations";

describe("memory locations", () => {
  it("starts with Lagos and Abuja, in the usual order", async () => {
    const locations = createMemoryLocations();
    expect((await locations.all()).map((l) => l.state)).toEqual(["Lagos", "Abuja"]);
  });

  it("adds areas (and the state's row) once, keeping the saved spelling", async () => {
    const locations = createMemoryLocations();
    expect(await locations.addArea("Oyo", "  Bodija ")).toBe("Bodija");
    expect(await locations.addArea("Oyo", "bodija")).toBe("Bodija");
    expect(await locations.addArea("Oyo", "Agodi")).toBe("Agodi");
    const oyo = (await locations.all()).find((l) => l.state === "Oyo");
    expect(oyo?.areas).toEqual(["Agodi", "Bodija"]);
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

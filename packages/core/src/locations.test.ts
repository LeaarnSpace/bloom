import { describe, expect, it } from "vitest";
import { eventInputErrors } from "./event-rules";
import type { EventInput } from "./events";
import {
  areaNameProblem,
  byStateOrder,
  findArea,
  isNigerianState,
  parseStateArea,
  tidyAreaName,
  withArea,
} from "./locations";

describe("area names", () => {
  it("tidies spaces and finds a saved area whatever the capitals", () => {
    expect(tidyAreaName("  victoria   island ")).toBe("victoria island");
    expect(findArea(["Ikeja", "Victoria Island"], " victoria  ISLAND")).toBe("Victoria Island");
    expect(findArea(["Ikeja"], "Yaba")).toBeUndefined();
  });

  it("adds a new area A–Z, and keeps the saved spelling of one already there", () => {
    expect(withArea(["Ikeja", "Yaba"], " lekki ")).toEqual({ areas: ["Ikeja", "lekki", "Yaba"], saved: "lekki" });
    expect(withArea(["Ikeja", "Yaba"], "IKEJA")).toEqual({ areas: ["Ikeja", "Yaba"], saved: "Ikeja" });
  });

  it("needs a name of a sensible length", () => {
    expect(areaNameProblem("   ")).toBe("Enter the area’s name.");
    expect(areaNameProblem("x".repeat(61))).toMatch(/under 60/);
    expect(areaNameProblem("Wuse 2")).toBeUndefined();
  });
});

describe("parseStateArea", () => {
  const all = [
    { id: "1", state: "Lagos", areas: ["GRA", "Victoria Island"] },
    { id: "2", state: "Rivers", areas: ["GRA"] },
  ];
  it("gives the saved spelling of an area in that state", () => {
    expect(parseStateArea(all, "Lagos", "  victoria   island ")).toEqual({ state: "Lagos", area: "Victoria Island" });
    expect(parseStateArea(all, "Rivers", "gra")).toEqual({ state: "Rivers", area: "GRA" });
  });
  it("refuses an area of another state, or an unknown state", () => {
    expect(parseStateArea(all, "Rivers", "Victoria Island")).toBeNull();
    expect(parseStateArea(all, "Kano", "GRA")).toBeNull();
    expect(parseStateArea(all, "Lagos", "")).toBeNull();
  });
});

describe("states", () => {
  it("knows every state and keeps the usual order", () => {
    expect(isNigerianState("Kano")).toBe(true);
    expect(isNigerianState("Atlantis")).toBe(false);
    expect(["Zamfara", "Abuja", "Kano", "Lagos"].sort(byStateOrder)).toEqual(["Lagos", "Abuja", "Kano", "Zamfara"]);
  });

  it("lets an event be in any state, with any area", () => {
    const event: EventInput = {
      title: "Funfair",
      organiserName: "Kidz Co",
      type: "one_off",
      summary: "Rides",
      startDate: "2026-12-14",
      startTime: "10:00",
      endTime: "16:00",
      timeZone: "Africa/Lagos",
      repeats: "none",
      online: false,
      venueAddress: "1 Ring Road",
      state: "Oyo",
      area: "Bodija",
      ageMin: 3,
      ageMax: 12,
      price: 0,
      tier: "free",
      whatToBring: [],
      safetyPoints: [],
    };
    expect(eventInputErrors(event).state).toBeUndefined();
    expect(eventInputErrors(event).area).toBeUndefined();
    expect(eventInputErrors({ ...event, state: "Atlantis" }).state).toBe("Choose a state from the list.");
    expect(eventInputErrors({ ...event, area: "x".repeat(61) }).area).toMatch(/under 60/);
  });
});

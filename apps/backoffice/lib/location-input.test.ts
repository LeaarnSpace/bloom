import type { Location } from "@bloom/core";
import { describe, expect, it } from "vitest";
import { parseStateArea } from "./location-input";

const LOCATIONS: Location[] = [
  { id: "1", state: "Lagos", areas: ["Lekki", "Victoria Island"] },
  { id: "2", state: "Rivers", areas: ["GRA"] },
];

const form = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [k, v] of Object.entries(fields)) data.set(k, v);
  return data;
};

describe("parseStateArea", () => {
  it("keeps the area's saved spelling", () => {
    expect(parseStateArea(form({ city: "Lagos", area: "victoria  island" }), LOCATIONS)).toEqual({
      city: "Lagos",
      area: "Victoria Island",
      errors: {},
    });
  });

  it("leaves the area optional", () => {
    expect(parseStateArea(form({ city: "Rivers", area: "" }), LOCATIONS)).toEqual({ city: "Rivers", errors: {} });
  });

  it("rejects a state with no row and an area of another state", () => {
    expect(parseStateArea(form({ city: "Kano" }), LOCATIONS).errors).toEqual({ city: "Choose a state." });
    expect(parseStateArea(form({ city: "Rivers", area: "Lekki" }), LOCATIONS).errors).toEqual({
      area: "Choose an area in Rivers.",
    });
  });
});

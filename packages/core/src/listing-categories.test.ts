import { describe, expect, it } from "vitest";
import { chosenCategories, listingCategories } from "./catalog";
import type { Listing } from "./domain";
import { searchListings } from "./listing-search";

const listing = (id: string, more: Partial<Listing>): Listing => ({
  id,
  providerId: "p",
  status: "approved",
  title: id,
  description: "",
  category: "STEM",
  city: "Lagos",
  location: { lat: 6.5, lng: 3.4 },
  createdAt: "2026-12-01T00:00:00Z",
  updatedAt: "2026-12-01T00:00:00Z",
  ...more,
});

describe("listing categories", () => {
  it("keep known ones once, in the list's order, the first as the main one", () => {
    expect(chosenCategories(["Sensory Needs", "Nope", "Physical & Athletic Development", "Sensory Needs"])).toEqual({
      category: "Physical & Athletic Development",
      categories: ["Physical & Athletic Development", "Sensory Needs"],
    });
    expect(chosenCategories([])).toEqual({ category: "", categories: [] });
  });
  it("fall back to the one category of older listings", () => {
    expect(listingCategories({ category: "STEM" })).toEqual(["STEM"]);
    expect(listingCategories({ category: "STEM", categories: ["STEM", "Sensory Needs"] })).toEqual([
      "STEM",
      "Sensory Needs",
    ]);
    expect(listingCategories({ category: "" })).toEqual([]);
  });
  it("find a listing in each of its categories, and count it once in each", () => {
    const all = [
      listing("swim", {
        category: "Physical & Athletic Development",
        categories: ["Physical & Athletic Development", "Sensory Needs"],
      }),
      listing("code", {}),
    ];
    expect(searchListings(all, { category: "Sensory Needs" }).items.map((l) => l.id)).toEqual(["swim"]);
    expect(searchListings(all, { category: "STEM" }).items.map((l) => l.id)).toEqual(["code"]);
    expect(searchListings(all, { text: "sensory" }).items.map((l) => l.id)).toEqual(["swim"]);
    expect(searchListings(all, {}).facets.category).toEqual([
      { value: "Physical & Athletic Development", count: 1 },
      { value: "Sensory Needs", count: 1 },
      { value: "STEM", count: 1 },
    ]);
  });
});

import { describe, expect, it } from "vitest";
import type { ActivityCard } from "./card";
import { buildListing } from "./listing";
import { DEFAULT_PARAMS, type ActivityParams } from "./params";

const today = "2026-12-16";

const card = (id: string, changes: Partial<ActivityCard> = {}): ActivityCard => ({
  id,
  title: `Activity ${id}`,
  category: "physical",
  eyebrow: "Physical & Athletic",
  tags: [],
  provider: { slug: "centre", name: "Centre" },
  place: "Yaba",
  area: "Yaba",
  city: "Lagos",
  ageBands: ["7-9"],
  ages: "7–9 years",
  format: "venue",
  formatLabel: "In person",
  season: "All year",
  days: ["sat"],
  dates: "All year",
  when: "Saturdays, 10am–12pm",
  run: "Saturdays",
  priceLabel: "",
  createdAt: "2026-12-01T09:00:00Z",
  ...changes,
  categories: changes.categories ?? [changes.category ?? "physical"],
});

const all = [
  card("swim", {
    title: "Swim Club",
    tags: ["Swimming"],
    categories: ["physical", "sensory"],
    price: 20_000,
    next: "2026-12-19",
  }),
  card("chess", {
    category: "cognitive",
    ageBands: ["10-12"],
    area: "Ikeja",
    place: "Ikeja",
    days: ["mon", "wed"],
    season: "School term",
    price: 10_000,
    next: "2027-01-11",
    createdAt: "2026-12-10T09:00:00Z",
  }),
  card("online", { category: "stem", format: "online", place: "Online", next: "2026-12-17", price: 30_000 }),
  card("unpriced", { category: "stem", area: undefined, createdAt: "2026-11-01T09:00:00Z" }),
];

const ids = (changes: Partial<ActivityParams>) =>
  buildListing(all, { ...DEFAULT_PARAMS, ...changes }, today).items.map((a) => a.id);

describe("filtering activities", () => {
  it("by category and each filter", () => {
    expect(ids({ category: "stem" })).toEqual(["online", "unpriced"]);
    expect(ids({ ageBands: ["10-12"] })).toEqual(["chess"]);
    expect(ids({ formats: ["online"] })).toEqual(["online"]);
    expect(ids({ seasons: ["School term"] })).toEqual(["chess"]);
    expect(ids({ days: ["wed", "sun"] })).toEqual(["chess"]);
  });

  it("finds an activity in each of its categories", () => {
    expect(ids({ category: "physical" })).toEqual(["swim"]);
    expect(ids({ category: "sensory" })).toEqual(["swim"]);
    expect(ids({ text: "sensory" })).toEqual(["swim"]);
  });

  it("matches any choice within a filter, and every filter", () => {
    expect(ids({ areas: ["Yaba", "Ikeja"] })).toEqual(["swim", "chess"]);
    expect(ids({ areas: ["Yaba", "Ikeja"], ageBands: ["7-9"] })).toEqual(["swim"]);
  });

  it("leaves online activities out of an area, and unpriced ones out of a price limit", () => {
    expect(ids({ areas: ["Yaba"] })).toEqual(["swim"]);
    expect(ids({ priceMax: 20_000 })).toEqual(["swim", "chess"]);
  });

  it("finds every word of a search in the title, tags, category, provider or place", () => {
    expect(ids({ text: "SWIMMING yaba" })).toEqual(["swim"]);
    expect(ids({ text: "academic" })).toEqual(["chess"]);
    expect(ids({ text: "centre" })).toHaveLength(4);
    expect(ids({ text: "swimming ikeja" })).toEqual([]);
  });
});

describe("sorting activities", () => {
  it("puts the soonest first and those without a date last", () => {
    expect(ids({})).toEqual(["online", "swim", "chess", "unpriced"]);
  });

  it("by price either way, with no price last", () => {
    expect(ids({ sort: "price_asc" })).toEqual(["chess", "swim", "online", "unpriced"]);
    expect(ids({ sort: "price_desc" })).toEqual(["online", "swim", "chess", "unpriced"]);
  });

  it("by newest, then title", () => {
    expect(ids({ sort: "newest" })).toEqual(["chess", "online", "swim", "unpriced"]);
  });
});

describe("what the page offers beside the results", () => {
  it("keeps every open category and area, whatever is chosen", () => {
    const listing = buildListing(all, { ...DEFAULT_PARAMS, category: "cognitive" }, today);
    expect(listing.open).toEqual(["physical", "sensory", "cognitive", "stem"]);
    expect(listing.areas).toEqual(["Ikeja", "Yaba"]);
    expect(listing.related).toEqual([]);
  });

  it("suggests others in the category when nothing matches, else any", () => {
    const related = (changes: Partial<ActivityParams>) =>
      buildListing(all, { ...DEFAULT_PARAMS, text: "nothing like it", ...changes }, today).related.map((a) => a.id);
    expect(related({ category: "stem" })).toEqual(["online", "unpriced"]);
    expect(related({ category: "spiritual" })).toEqual(["swim", "chess", "online"]);
  });
});

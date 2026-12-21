import { describe, expect, it } from "vitest";
import type { ListingInput } from "./domain";
import type { StoredFile } from "./files";
import { missingListingLabels } from "./listing-labels";
import { hasListingCover, missingListingSteps } from "./listing-rules";
import { listingPictures, listingUploads } from "./pictures";

const file = (key: string): StoredFile => ({ key, name: key, contentType: "image/webp", size: 1, uploadedAt: "" });

const basics: ListingInput = {
  title: "Swim camp",
  category: "Physical & Athletic Development",
  description: "Lessons in the pool.",
  city: "Lagos",
  location: { lat: 6.5, lng: 3.4 },
};

describe("listing pictures", () => {
  it("needs a cover; other photos are optional", () => {
    expect(hasListingCover(basics)).toBe(false);
    expect(hasListingCover({ ...basics, photos: [file("p")] })).toBe(false);
    expect(hasListingCover({ ...basics, cover: file("c") })).toBe(true);
  });

  it("accepts a picture address instead (back-office listings)", () => {
    expect(hasListingCover({ ...basics, imageUrl: "https://example.com/a.jpg" })).toBe(true);
  });

  it("leaves the basics step unfinished without a cover, and says so", () => {
    expect(missingListingSteps(basics)).toContain("basics");
    expect(missingListingLabels(basics)[0]).toBe("Activity basics (cover photo)");
    expect(missingListingSteps({ ...basics, cover: file("c") })).not.toContain("basics");
  });

  it("lists the cover first, then the photos, then the price list", () => {
    const l = { cover: file("c"), photos: [file("p1"), file("p2")], priceList: file("pl") };
    expect(listingPictures(l).map((f) => f.key)).toEqual(["c", "p1", "p2"]);
    expect(listingUploads(l).map((f) => f.key)).toEqual(["c", "p1", "p2", "pl"]);
  });
});

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";
import { BLOOM_ICON_SVG } from "@bloom/brand-icon/icon-svg";

// The logo shows bloom-icon.svg, a file copy of BLOOM_ICON_SVG (which the
// share pictures and app icons draw from): they must not drift apart.
describe("the logo's icon file", () => {
  it("is the same SVG as BLOOM_ICON_SVG", () => {
    const file = createRequire(import.meta.url)
      .resolve("@bloom/brand-icon/logo")
      .replace(/logo\.tsx$/, "bloom-icon.svg");
    expect(readFileSync(file, "utf8")).toBe(BLOOM_ICON_SVG);
  });
});

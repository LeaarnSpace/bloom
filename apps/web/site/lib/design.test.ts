import { describe, expect, it } from "vitest";
import { defaultDesignId, designs, seasons } from "@bloom/designs";
import { designFromCookie, DEFAULT_DESIGN, DESIGNS, SEASONS } from "./design";

describe("the proxy's design choice", () => {
  it("uses the main site's designs, fallback and seasons", () => {
    expect(designs.map((d) => d.id).sort()).toEqual([...DESIGNS].sort());
    expect(DEFAULT_DESIGN).toBe(defaultDesignId);
    expect(SEASONS).toEqual(seasons);
  });

  it("follows the cookie, else the fallback", () => {
    expect(designFromCookie("warm")).toBe("warm");
    expect(designFromCookie("clean")).toBe("clean");
    expect(designFromCookie("auto")).toBe(DEFAULT_DESIGN);
    expect(designFromCookie(undefined)).toBe(DEFAULT_DESIGN);
    expect(designFromCookie("nonsense")).toBe(DEFAULT_DESIGN);
  });
});

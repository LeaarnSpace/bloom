import { describe, expect, it } from "vitest";
import { defaultDesignId, designs, seasons } from "@bloom/designs";
import { designFromCookie, EVENTS_DEFAULT_DESIGN, EVENTS_DESIGNS, EVENTS_SEASONS } from "./design";

describe("the proxy's design choice", () => {
  it("uses the main site's designs, fallback and seasons", () => {
    expect(designs.map((d) => d.id).sort()).toEqual([...EVENTS_DESIGNS].sort());
    expect(EVENTS_DEFAULT_DESIGN).toBe(defaultDesignId);
    expect(EVENTS_SEASONS).toEqual(seasons);
  });

  it("follows the cookie, else the fallback", () => {
    expect(designFromCookie("warm")).toBe("warm");
    expect(designFromCookie("clean")).toBe("clean");
    expect(designFromCookie("auto")).toBe(EVENTS_DEFAULT_DESIGN);
    expect(designFromCookie(undefined)).toBe(EVENTS_DEFAULT_DESIGN);
    expect(designFromCookie("nonsense")).toBe(EVENTS_DEFAULT_DESIGN);
  });
});

import { describe, expect, it } from "vitest";
import { formatNaira, parseNaira } from "./money";

describe("naira", () => {
  it("formats whole naira", () => {
    expect(formatNaira(7500)).toBe("₦7,500");
    expect(formatNaira(0)).toBe("₦0");
  });
  it("reads what people type", () => {
    expect(parseNaira("₦7,500")).toBe(7500);
    expect(parseNaira(" 7 500 ")).toBe(7500);
    expect(parseNaira("")).toBeUndefined();
    expect(parseNaira("7.5")).toBeNull();
    expect(parseNaira("-3")).toBeNull();
  });
});

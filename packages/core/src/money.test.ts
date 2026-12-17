import { describe, expect, it } from "vitest";
import { formatCount, formatNaira, formatPrice, parseNaira } from "./money";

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
  it("formats prices and counts", () => {
    expect(formatPrice({ amount: 7500, currency: "NGN" }, "Price on request")).toBe("₦7,500");
    expect(formatPrice(undefined, "Price on request")).toBe("Price on request");
    expect(formatCount(12500)).toBe("12,500");
  });
});

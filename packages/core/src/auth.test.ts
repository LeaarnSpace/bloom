import { describe, expect, it } from "vitest";
import { parseEmail, parseIdentifier, parsePhone } from "./auth";

describe("parseEmail", () => {
  it("lowercases and trims a valid address", () => {
    expect(parseEmail("  Ada@Example.COM ")).toBe("ada@example.com");
  });
  it("rejects anything that isn't an address", () => {
    for (const raw of ["", "ada", "ada@", "ada@example", "a b@example.com", "08031234567"]) {
      expect(parseEmail(raw)).toBeNull();
    }
  });
});

describe("parsePhone", () => {
  it("takes numbers without a country code as Nigerian", () => {
    for (const raw of ["08031234567", "0803 123 4567", "(0803) 123-4567", "2348031234567", "+234 803 123 4567"]) {
      expect(parsePhone(raw)).toBe("+2348031234567");
    }
    expect(parsePhone("01 234 5678")).toBe("+23412345678"); // Lagos landline
  });
  it("accepts numbers from anywhere with a country code", () => {
    expect(parsePhone("+44 7911 123456")).toBe("+447911123456");
    expect(parsePhone("0044 7911 123456")).toBe("+447911123456");
    expect(parsePhone("+1 (415) 555-0123")).toBe("+14155550123");
    expect(parsePhone("+233.24.123.4567")).toBe("+233241234567");
  });
  it("rejects what can't be a phone number", () => {
    for (const raw of [
      "",
      "ada@example.com",
      "7911123456", // no country code, no leading 0
      "+0441234567", // country codes don't start with 0
      "+12345", // too short
      "+1234567890123456", // too long
      "080312345678", // a Nigerian number with a digit too many
      "+44 7911 abc456",
    ]) {
      expect(parsePhone(raw)).toBeNull();
    }
  });
});

describe("parseIdentifier", () => {
  it("says which kind it is", () => {
    expect(parseIdentifier("Ada@example.com")).toEqual({ kind: "email", value: "ada@example.com" });
    expect(parseIdentifier("0803 123 4567")).toEqual({ kind: "phone", value: "+2348031234567" });
    expect(parseIdentifier("hello")).toBeNull();
  });
});

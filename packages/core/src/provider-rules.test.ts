import { describe, expect, it } from "vitest";
import { PHONE_PROBLEM, parseOptionalPhone, parseProviderProfile } from "./provider-rules";

describe("parseOptionalPhone", () => {
  it("gives undefined for blank, null for bad, E.164 otherwise", () => {
    expect(parseOptionalPhone("  ")).toBeUndefined();
    expect(parseOptionalPhone("123")).toBeNull();
    expect(parseOptionalPhone("0803 123 4567")).toBe("+2348031234567");
    expect(parseOptionalPhone("+44 7911 123456")).toBe("+447911123456");
  });
});

describe("parseProviderProfile", () => {
  it("parses only the fields given", () => {
    expect(parseProviderProfile({})).toEqual({ values: {}, errors: {} });
  });

  it("parses good values and clears blank optional ones", () => {
    const { values, errors } = parseProviderProfile({
      name: "Blue Wave Swim",
      description: "Swimming lessons for children of all ages.",
      phone: "0803 123 4567",
      whatsapp: "",
      publicEmail: "Hello@BlueWave.ng",
      website: "https://bluewave.ng",
      yearsExperience: "12",
      experienceSummary: "",
    });
    expect(errors).toEqual({});
    expect(values).toEqual({
      name: "Blue Wave Swim",
      description: "Swimming lessons for children of all ages.",
      phone: "+2348031234567",
      whatsapp: undefined,
      publicEmail: "hello@bluewave.ng",
      website: "https://bluewave.ng",
      yearsExperience: 12,
      experienceSummary: undefined,
    });
  });

  it("uses the back office's limits", () => {
    const { errors } = parseProviderProfile({
      name: "B",
      description: "x".repeat(2001),
      website: "bluewave.ng",
      yearsExperience: "81",
      phone: "12345",
      publicEmail: "not-an-email",
      category: "Nope",
    });
    expect(errors).toEqual({
      name: "Enter a name (2–80 characters).",
      description: "Enter a description (10–2,000 characters).",
      website: "Enter a full web address starting with https://, or leave it empty.",
      yearsExperience: "Enter whole years, from 0 to 80.",
      phone: PHONE_PROBLEM,
      publicEmail: "Enter a valid email address, or leave it empty.",
      category: "Choose a category from the list.",
    });
  });
});

import { describe, expect, it } from "vitest";
import { parseDeactivation, parseRetentionForm, parseRiskChange } from "./account-input";

const form = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [k, v] of Object.entries(fields)) data.set(k, v);
  return data;
};

describe("parseDeactivation", () => {
  it("needs a reason and a known risk status", () => {
    expect(parseDeactivation(form({ reason: " Fake listings ", riskStatus: "CONFIRMED_FRAUD" }))).toEqual({
      ok: true,
      value: { reason: "Fake listings", riskStatus: "CONFIRMED_FRAUD" },
    });
    const refused = parseDeactivation(form({ reason: "", riskStatus: "MAYBE" }));
    expect(refused.ok === false && Object.keys(refused.errors)).toEqual(["reason", "riskStatus"]);
  });
});

describe("parseRiskChange", () => {
  it("needs a note", () => {
    expect(parseRiskChange(form({ riskStatus: "RESTRICTED", note: "Copied listings" })).ok).toBe(true);
    const refused = parseRiskChange(form({ riskStatus: "RESTRICTED", note: " " }));
    expect(refused.ok === false && refused.errors.note).toBe("Add a note saying why.");
  });
});

describe("parseRetentionForm", () => {
  it("takes whole days", () => {
    expect(parseRetentionForm(form({ days: "90" }))).toEqual({ ok: true, value: 90 });
    expect(parseRetentionForm(form({ days: "0" })).ok).toBe(false);
  });
});

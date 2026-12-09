import { describe, expect, it } from "vitest";
import { parsePlanForm, parseProviderPlanForm } from "./plan-forms";

const form = (entries: [string, string][]) => {
  const fd = new FormData();
  for (const [k, v] of entries) fd.append(k, v);
  return fd;
};
const base: [string, string][] = [
  ["name", "Pro"],
  ["priceMonthly", "₦7,500"],
  ["priceYearly", ""],
  ["feature", "lead_inbox"],
];

describe("parsePlanForm", () => {
  it("needs a length when trials are on", () => {
    const r = parsePlanForm("pro", form([...base, ["trialsOffered", "on"], ["trialDays", ""]]));
    expect(r).toEqual({ ok: false, error: "Enter a trial length from 1 to 365 days." });
  });
  it("saves trials on with a length", () => {
    const r = parsePlanForm("pro", form([...base, ["trialsOffered", "on"], ["trialDays", "14"]]));
    expect(r).toMatchObject({
      ok: true,
      value: { trialsOffered: true, trialDays: 14, priceMonthly: 7500, priceYearly: null },
    });
  });
  it("turns trials off but keeps the length", () => {
    const r = parsePlanForm("pro", form([...base, ["trialDays", "14"]]));
    expect(r).toMatchObject({ ok: true, value: { trialsOffered: false, trialDays: 14 } });
  });
  it("gives Free no trial", () => {
    const r = parsePlanForm("free", form([...base, ["trialsOffered", "on"], ["trialDays", "14"]]));
    expect(r.ok && r.value.trialsOffered).toBeUndefined();
  });
});

describe("parseProviderPlanForm", () => {
  it("reads each choice", () => {
    expect(parseProviderPlanForm(form([["choice", "free"]]))).toMatchObject({ ok: true, value: { kind: "free" } });
    expect(parseProviderPlanForm(form([["choice", "pro:active"]]))).toMatchObject({
      value: { change: { plan: "pro", status: "active" } },
    });
    expect(
      parseProviderPlanForm(
        form([
          ["choice", "pro:trial"],
          ["trialDays", "7"],
        ]),
      ),
    ).toMatchObject({
      value: { change: { status: "trialing" }, trialDays: 7 },
    });
    expect(
      parseProviderPlanForm(
        form([
          ["choice", "pro:trial"],
          ["trialDays", "0"],
        ]),
      ).ok,
    ).toBe(false);
    expect(parseProviderPlanForm(form([["choice", "gold:active"]])).ok).toBe(false);
  });
});

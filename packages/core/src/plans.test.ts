import { describe, expect, it } from "vitest";
import {
  DEFAULT_CATALOG,
  entitlementFor,
  entitlementLabel,
  hasFeature,
  inFeatureOrder,
  trialEnd,
  trialOffer,
  type PlanCatalog,
  type Subscription,
} from "./plans";

const now = new Date("2026-12-08T12:00:00Z");
const live: PlanCatalog = { ...DEFAULT_CATALOG, previewAllPro: false };
const sub = (changes: Partial<Subscription>): Subscription => ({
  providerId: "p1",
  plan: "pro",
  status: "active",
  setBy: "admin@bloom.ng",
  setAt: "2026-12-01T00:00:00Z",
  ...changes,
});

describe("entitlementFor", () => {
  it("is Free with no plan on record", () => {
    const e = entitlementFor(live, null, now);
    expect(e).toMatchObject({ plan: "free", source: "default" });
    expect(hasFeature(e, "lead_inbox")).toBe(false);
    expect(hasFeature(e, "enquiries_chat")).toBe(true);
  });

  it("gives Pro to a provider put on Pro", () => {
    const e = entitlementFor(live, sub({}), now);
    expect(e).toMatchObject({ plan: "pro", source: "subscription", planName: "Pro" });
    expect(hasFeature(e, "lead_inbox")).toBe(true);
  });

  it("gives Pro during a trial, and Free once it ends", () => {
    const trial = sub({ status: "trialing", trialEndsAt: "2026-12-15T12:00:00Z" });
    expect(entitlementFor(live, trial, now)).toMatchObject({ plan: "pro", source: "trial" });
    expect(entitlementFor(live, trial, new Date("2026-12-15T12:00:00Z"))).toMatchObject({ plan: "free" });
    expect(entitlementFor(live, sub({ status: "trialing" }), now).plan).toBe("free");
  });

  it("gives everyone Pro while the preview switch is on", () => {
    expect(entitlementFor(DEFAULT_CATALOG, null, now)).toMatchObject({ plan: "pro", source: "preview" });
  });

  it("follows the features ticked for each plan", () => {
    const catalog: PlanCatalog = {
      ...live,
      plans: live.plans.map((p) => (p.key === "free" ? { ...p, features: [...p.features, "insights"] } : p)),
    };
    expect(hasFeature(entitlementFor(catalog, null, now), "insights")).toBe(true);
  });
});

describe("helpers", () => {
  it("labels the plan", () => {
    expect(entitlementLabel(entitlementFor(DEFAULT_CATALOG, null, now))).toBe("Pro · preview");
    const trial = sub({ status: "trialing", trialEndsAt: "2026-12-15T12:00:00Z" });
    expect(entitlementLabel(entitlementFor(live, trial, now))).toBe("Pro · trial until 15 Dec");
    expect(entitlementLabel(entitlementFor(live, null, now))).toBe("Free");
  });

  it("offers a trial only when it's turned on and has a length", () => {
    expect(trialOffer({ trialsOffered: false, trialDays: 7 })).toBeUndefined();
    expect(trialOffer({ trialsOffered: true, trialDays: 0 })).toBeUndefined();
    expect(trialOffer({ trialsOffered: true, trialDays: 7 })).toBe(7);
    // Undecided, so Pro starts without one.
    expect(trialOffer(DEFAULT_CATALOG.plans[1]!)).toBeUndefined();
  });

  it("works out a trial's end", () => {
    expect(trialEnd(now, 7)).toBe("2026-12-15T12:00:00.000Z");
  });

  it("orders features and drops unknown ones", () => {
    expect(inFeatureOrder(["lead_inbox", "nope", "insights", "insights"])).toEqual(["insights", "lead_inbox"]);
  });
});

import { describe, expect, it } from "vitest";
import { providerEntitlement } from "@bloom/core";
import { createMemoryPlans } from "./plans";

const at = "2026-12-08T12:00:00Z";

describe("memory plans", () => {
  it("puts providers on plans and back to Free", async () => {
    const plans = createMemoryPlans();
    await plans.setPreviewAllPro(false);
    const now = new Date(at);
    expect((await providerEntitlement(plans, "p1", now)).plan).toBe("free");
    await plans.setSubscription("p1", {
      plan: "pro",
      status: "trialing",
      trialEndsAt: "2026-12-15T12:00:00Z",
      setBy: "a@bloom.ng",
      setAt: at,
    });
    expect(await providerEntitlement(plans, "p1", now)).toMatchObject({ plan: "pro", source: "trial" });
    await plans.setSubscription("p1", {
      plan: "pro",
      status: "active",
      trialEndsAt: "x",
      setBy: "a@bloom.ng",
      setAt: at,
    });
    expect((await plans.subscription("p1"))?.trialEndsAt).toBeUndefined();
    await plans.clearSubscription("p1");
    expect((await providerEntitlement(plans, "p1", now)).plan).toBe("free");
  });

  it("edits plans and features without touching the seed", async () => {
    const plans = createMemoryPlans();
    await plans.updatePlan("free", { features: ["lead_inbox", "reviews"], priceMonthly: null });
    await plans.updateFeature("reviews", { name: "Parent reviews" });
    const catalog = await plans.catalog();
    expect(catalog.plans[0]!.features).toEqual(["reviews", "lead_inbox"]);
    expect(catalog.features.find((f) => f.key === "reviews")?.name).toBe("Parent reviews");
    expect((await createMemoryPlans().catalog()).features.find((f) => f.key === "reviews")?.name).not.toBe(
      "Parent reviews",
    );
  });
});

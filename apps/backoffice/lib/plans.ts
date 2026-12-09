import { entitlementFor, type Entitlement } from "@bloom/core";
import { services } from "@/services";

// Each provider's plan, read the same way the provider app does
// (entitlementFor in @bloom/core). The plan forms are checked in plan-forms.ts.

/** Each provider's current plan, for lists. One read of each table. */
export async function entitlements(): Promise<{ of: (providerId: string) => Entitlement }> {
  const [catalog, subscriptions] = await Promise.all([services.plans.catalog(), services.plans.subscriptions()]);
  const byProvider = new Map(subscriptions.map((s) => [s.providerId, s]));
  const now = new Date();
  return { of: (id) => entitlementFor(catalog, byProvider.get(id) ?? null, now) };
}

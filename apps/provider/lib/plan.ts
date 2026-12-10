import {
  entitlementFor,
  providerEntitlement,
  type Entitlement,
  type Plan,
  type PlanCatalog,
  type Provider,
} from "@bloom/core";
import { cache } from "react";
import { services } from "@/services";

// Plans, prices and who is on which plan live in the database (services.plans),
// shared with the back office and the main site, so the provider app never
// keeps its own copy. Every plan check in this app goes through here, and
// gates on a feature (hasFeature from @bloom/core) rather than on "is Pro", so
// moving a feature between plans in the back office is all it takes.

// Once per request, however many components ask.
export const getPlanCatalog = cache((): Promise<PlanCatalog> => services.plans.catalog());

// Keyed by id (not the provider object) so every caller in a request shares one lookup.
const entitlementById = cache(async (providerId: string | null): Promise<Entitlement> => {
  // No provider profile yet: nothing to unlock, so show Free whatever the preview switch says.
  if (!providerId) return entitlementFor({ ...(await getPlanCatalog()), previewAllPro: false }, null, new Date());
  return providerEntitlement(
    { catalog: getPlanCatalog, subscription: (id) => services.plans.subscription(id) },
    providerId,
  );
});

// What the signed-in provider gets right now (preview, trial, plan or Free).
export function getEntitlement(provider: Pick<Provider, "id"> | null | undefined): Promise<Entitlement> {
  return entitlementById(provider?.id ?? null);
}

// How many months a year's price saves against paying monthly; 0 when it saves
// nothing (or a price is missing), so callers can leave the note out.
export function monthsFreeYearly(plan: Plan): number {
  if (!plan.priceMonthly || !plan.priceYearly) return 0;
  return Math.max(0, Math.round(12 - plan.priceYearly / plan.priceMonthly));
}

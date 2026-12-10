import {
  DEFAULT_CATALOG,
  findPlan,
  inFeatureOrder,
  type PlanCatalog,
  type PlanStore,
  type Subscription,
} from "@bloom/core";

// Plans and providers' plans in memory (local development without a database),
// starting from the same catalog as the database seed.
export function createMemoryPlans(seed: PlanCatalog = DEFAULT_CATALOG, subscriptions: Subscription[] = []): PlanStore {
  const catalog: PlanCatalog = structuredClone(seed);
  const rows = new Map(subscriptions.map((s) => [s.providerId, { ...s }]));
  return {
    async catalog() {
      return structuredClone(catalog);
    },
    async updatePlan(key, changes) {
      const plan = findPlan(catalog, key);
      if (!plan) return;
      if (changes.name !== undefined) plan.name = changes.name;
      if (changes.priceMonthly !== undefined) plan.priceMonthly = changes.priceMonthly ?? undefined;
      if (changes.priceYearly !== undefined) plan.priceYearly = changes.priceYearly ?? undefined;
      if (changes.trialsOffered !== undefined) plan.trialsOffered = changes.trialsOffered;
      if (changes.trialDays !== undefined) plan.trialDays = changes.trialDays;
      if (changes.features) plan.features = inFeatureOrder(changes.features);
    },
    async updateFeature(key, changes) {
      const feature = catalog.features.find((f) => f.key === key);
      if (!feature) return;
      if (changes.name !== undefined) feature.name = changes.name;
      if (changes.description !== undefined) feature.description = changes.description;
    },
    async setPreviewAllPro(on) {
      catalog.previewAllPro = on;
    },
    async subscription(providerId) {
      const row = rows.get(providerId);
      return row ? { ...row } : null;
    },
    async subscriptions() {
      return [...rows.values()].map((r) => ({ ...r }));
    },
    async setSubscription(providerId, change) {
      const row: Subscription = { providerId, ...change };
      if (row.status !== "trialing") delete row.trialEndsAt;
      rows.set(providerId, row);
      return { ...row };
    },
    async clearSubscription(providerId) {
      rows.delete(providerId);
    },
  };
}

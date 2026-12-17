// Provider plans (Free and Pro), what each includes, and which plan each
// provider is on. One source for all three apps: the back office sets it, the
// provider app gates on it, and anything else that shows a plan reads it here.
//
// Billing isn't built, so plans and trials are given by staff in the back
// office. A trial counts until it ends, then the provider is back on Free.
// Whether a plan has trials at all is a back-office choice (trialsOffered):
// off, providers aren't offered one and staff can't start one.
// While the preview switch is on, every provider gets Pro.

import { PLATFORM_TIME_ZONE } from "./time";

export const PLAN_KEYS = ["free", "pro"] as const;
export type PlanKey = (typeof PLAN_KEYS)[number];
export const isPlanKey = (value: unknown): value is PlanKey => PLAN_KEYS.includes(value as PlanKey);

/**
 * Every feature a plan can include. The keys are fixed here because the apps
 * check them; names, descriptions and which plan has which are in the database
 * and edited in the back office. `gated` features change what a provider can
 * do; the rest are listed on the plans page but always on.
 */
export const FEATURES = [
  { key: "public_profile", gated: false },
  { key: "verification_badges", gated: false },
  { key: "enquiries_chat", gated: false },
  { key: "interest_count", gated: false },
  { key: "reviews", gated: false },
  { key: "insights", gated: true },
  { key: "parent_interest", gated: false },
  { key: "unmet_demand", gated: false },
  { key: "benchmarking", gated: false },
  { key: "rich_profile", gated: true },
  { key: "trials_open_days", gated: true },
  { key: "whatsapp_handoff", gated: true },
  { key: "lead_inbox", gated: true },
] as const;
export type FeatureKey = (typeof FEATURES)[number]["key"];
export const FEATURE_KEYS: readonly FeatureKey[] = FEATURES.map((f) => f.key);
export const isFeatureKey = (value: unknown): value is FeatureKey => FEATURE_KEYS.includes(value as FeatureKey);
export const isGatedFeature = (key: FeatureKey): boolean => FEATURES.find((f) => f.key === key)!.gated;

export interface Feature {
  key: FeatureKey;
  name: string;
  description: string;
}

export interface Plan {
  key: PlanKey;
  name: string;
  /** Whole naira; undefined is free. */
  priceMonthly?: number;
  priceYearly?: number;
  /** Whether this plan has a free trial at all (set in the back office). */
  trialsOffered: boolean;
  /** Its usual length, when trials are offered. */
  trialDays: number;
  /** In the order of FEATURES. */
  features: FeatureKey[];
}

export interface PlanCatalog {
  /** In the order of PLAN_KEYS. */
  plans: Plan[];
  /** In the order of FEATURES. */
  features: Feature[];
  /** Every provider gets Pro while Bloom is in preview (back-office switch). */
  previewAllPro: boolean;
}

export const SUBSCRIPTION_STATUSES = ["active", "trialing"] as const;
export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number];

/** The plan staff put a provider on. No row means Free. */
export interface Subscription {
  providerId: string;
  plan: PlanKey;
  status: SubscriptionStatus;
  /** UTC instant; set for trials. */
  trialEndsAt?: string;
  /** Staff email. */
  setBy: string;
  setAt: string;
  note?: string;
}

export interface SubscriptionChange {
  plan: PlanKey;
  status: SubscriptionStatus;
  trialEndsAt?: string;
  setBy: string;
  setAt: string;
  note?: string;
}

export interface PlanChanges {
  name?: string;
  priceMonthly?: number | null;
  priceYearly?: number | null;
  trialsOffered?: boolean;
  trialDays?: number;
  features?: FeatureKey[];
}

/**
 * Cache tag for a cached PlanStore.catalog() (plans, features and the preview
 * switch: changed only in the back office). Whatever caches the catalog tags
 * it with this, and whatever changes it (updatePlan, updateFeature,
 * setPreviewAllPro) clears it. Subscriptions are per provider and not covered.
 */
export const PLANS_TAG = "plans";

export interface PlanStore {
  catalog(): Promise<PlanCatalog>;
  updatePlan(key: PlanKey, changes: PlanChanges): Promise<void>;
  updateFeature(key: FeatureKey, changes: { name?: string; description?: string }): Promise<void>;
  setPreviewAllPro(on: boolean): Promise<void>;
  subscription(providerId: string): Promise<Subscription | null>;
  /** Every provider with a row (everyone else is on Free). */
  subscriptions(): Promise<Subscription[]>;
  setSubscription(providerId: string, change: SubscriptionChange): Promise<Subscription>;
  /** Back to Free. */
  clearSubscription(providerId: string): Promise<void>;
}

/** One plan from the catalog by key. */
export const findPlan = (catalog: Pick<PlanCatalog, "plans">, key: PlanKey): Plan | undefined =>
  catalog.plans.find((p) => p.key === key);

/** Why a provider is on the plan they're on. */
export type EntitlementSource = "preview" | "trial" | "subscription" | "default";

/** What a provider gets right now. Work it out with entitlementFor. */
export interface Entitlement {
  plan: PlanKey;
  planName: string;
  source: EntitlementSource;
  /** Only for a running trial. */
  trialEndsAt?: string;
  features: readonly FeatureKey[];
}

/**
 * The plan a provider is on at `now`: Pro for everyone during the preview,
 * else their trial until it ends, else their plan, else Free.
 */
export function entitlementFor(catalog: PlanCatalog, subscription: Subscription | null, now: Date): Entitlement {
  const of = (key: PlanKey, source: EntitlementSource, trialEndsAt?: string): Entitlement => {
    const plan = findPlan(catalog, key);
    return { plan: key, planName: plan?.name ?? key, source, trialEndsAt, features: plan?.features ?? [] };
  };
  if (catalog.previewAllPro) return of("pro", "preview");
  if (subscription?.status === "trialing") {
    const ends = subscription.trialEndsAt ? Date.parse(subscription.trialEndsAt) : NaN;
    return ends > now.getTime() ? of(subscription.plan, "trial", subscription.trialEndsAt) : of("free", "default");
  }
  if (subscription?.status === "active") return of(subscription.plan, "subscription");
  return of("free", "default");
}

export const hasFeature = (entitlement: Entitlement, feature: FeatureKey): boolean =>
  entitlement.features.includes(feature);

/** Looks up and works out one provider's plan. */
export async function providerEntitlement(
  store: Pick<PlanStore, "catalog" | "subscription">,
  providerId: string,
  now = new Date(),
): Promise<Entitlement> {
  const [catalog, subscription] = await Promise.all([store.catalog(), store.subscription(providerId)]);
  return entitlementFor(catalog, subscription, now);
}

/** "Pro", "Pro · trial until 15 Dec", "Pro · preview". */
export function entitlementLabel(entitlement: Entitlement, timeZone = PLATFORM_TIME_ZONE): string {
  if (entitlement.source === "preview") return `${entitlement.planName} · preview`;
  if (entitlement.source === "trial" && entitlement.trialEndsAt) {
    const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone }).format(
      new Date(entitlement.trialEndsAt),
    );
    return `${entitlement.planName} · trial until ${day}`;
  }
  return entitlement.planName;
}

export const TRIAL_DAYS_MAX = 365;
export const PLAN_NAME_MAX = 40;
export const FEATURE_TEXT_MAX = 160;

/** The plan's free trial in days, or undefined when it has none. */
export const trialOffer = (plan: Pick<Plan, "trialsOffered" | "trialDays">): number | undefined =>
  plan.trialsOffered && plan.trialDays > 0 ? plan.trialDays : undefined;

/** When a trial of `days` days started at `from` ends. */
export const trialEnd = (from: Date, days: number): string =>
  new Date(from.getTime() + days * 86_400_000).toISOString();

/** Sorts feature keys into the order of FEATURES, dropping unknown ones and repeats. */
export const inFeatureOrder = (keys: readonly string[]): FeatureKey[] => FEATURE_KEYS.filter((k) => keys.includes(k));

/**
 * The catalog Bloom starts with (the same as the 0012 migration's seed), from
 * the provider app's plans page. The preview switch starts on, as the app was.
 */
export const DEFAULT_CATALOG: PlanCatalog = {
  previewAllPro: true,
  features: [
    { key: "public_profile", name: "Public profile and listings", description: "" },
    { key: "verification_badges", name: "Verification badges (Listed to Bloom Trusted)", description: "" },
    { key: "enquiries_chat", name: "Parent enquiries and chat", description: "" },
    { key: "interest_count", name: "A count of parents who showed interest", description: "" },
    { key: "reviews", name: "Reviews from parents who attended", description: "" },
    {
      key: "insights",
      name: "Insights: profile views, saves, enquiries, trials and enrolments",
      description: "The dashboard's numbers and charts.",
    },
    { key: "parent_interest", name: "Parent interest and waitlist", description: "" },
    { key: "unmet_demand", name: "Unmet demand in your area", description: "" },
    { key: "benchmarking", name: "Benchmarking against similar providers", description: "" },
    {
      key: "rich_profile",
      name: "Rich profile: photo and video gallery, fee breakdown, programme outline and an optional banner",
      description: "",
    },
    { key: "trials_open_days", name: "Trial and open-day booking", description: "" },
    { key: "whatsapp_handoff", name: "WhatsApp handoff with context attached", description: "" },
    { key: "lead_inbox", name: "Lead inbox with the details parents agree to share", description: "" },
  ],
  plans: [
    {
      key: "free",
      name: "Free",
      trialsOffered: false,
      trialDays: 0,
      features: ["public_profile", "verification_badges", "enquiries_chat", "interest_count", "reviews"],
    },
    {
      key: "pro",
      name: "Pro",
      priceMonthly: 7_500,
      priceYearly: 75_000,
      // Undecided whether Pro will have a trial: off until staff turn it on.
      trialsOffered: false,
      trialDays: 7,
      features: [
        "public_profile",
        "verification_badges",
        "enquiries_chat",
        "interest_count",
        "reviews",
        "insights",
        "parent_interest",
        "unmet_demand",
        "benchmarking",
        "rich_profile",
        "trials_open_days",
        "whatsapp_handoff",
        "lead_inbox",
      ],
    },
  ],
};

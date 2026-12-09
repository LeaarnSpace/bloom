import {
  FEATURE_KEYS,
  inFeatureOrder,
  PLAN_KEYS,
  type Feature,
  type FeatureKey,
  type Plan,
  type PlanKey,
  type PlanStore,
  type Subscription,
} from "@bloom/core";
import { eq, sql } from "drizzle-orm";
import type { Database } from "./client";
import { appSettings, features, planFeatures, plans, providerSubscriptions } from "./schema";

const PREVIEW = "preview_all_pro";

type SubscriptionRow = typeof providerSubscriptions.$inferSelect;

const toSubscription = (r: SubscriptionRow): Subscription => ({
  providerId: r.providerId,
  plan: r.planKey as PlanKey,
  status: r.status as Subscription["status"],
  trialEndsAt: r.trialEndsAt?.toISOString(),
  setBy: r.setBy,
  setAt: r.setAt.toISOString(),
  note: r.note ?? undefined,
});

const byOrder =
  <T>(order: readonly string[], key: (t: T) => string) =>
  (a: T, b: T) =>
    order.indexOf(key(a)) - order.indexOf(key(b));

// Five small tables, read whole: a handful of rows each.
export function createPostgresPlans(db: Database): PlanStore {
  return {
    async catalog() {
      const [planRows, featureRows, links, setting] = await Promise.all([
        db.select().from(plans),
        db.select().from(features),
        db.select().from(planFeatures),
        db.select().from(appSettings).where(eq(appSettings.key, PREVIEW)),
      ]);
      // Only the features the app knows; a row for a retired key is ignored.
      const known = featureRows.filter((f) => FEATURE_KEYS.includes(f.key as FeatureKey));
      return {
        plans: planRows
          .filter((p) => PLAN_KEYS.includes(p.key as PlanKey))
          .sort(byOrder(PLAN_KEYS, (p) => p.key))
          .map((p): Plan => ({
            key: p.key as PlanKey,
            name: p.name,
            priceMonthly: p.priceMonthly ?? undefined,
            priceYearly: p.priceYearly ?? undefined,
            trialsOffered: p.trialsOffered,
            trialDays: p.trialDays,
            features: inFeatureOrder(links.filter((l) => l.planKey === p.key).map((l) => l.featureKey)),
          })),
        features: known
          .sort(byOrder(FEATURE_KEYS, (f) => f.key))
          .map((f): Feature => ({ key: f.key as FeatureKey, name: f.name, description: f.description })),
        previewAllPro: setting[0]?.value === true,
      };
    },
    async updatePlan(key, changes) {
      await db.transaction(async (tx) => {
        const set: Partial<typeof plans.$inferInsert> = {};
        if (changes.name !== undefined) set.name = changes.name;
        if (changes.priceMonthly !== undefined) set.priceMonthly = changes.priceMonthly;
        if (changes.priceYearly !== undefined) set.priceYearly = changes.priceYearly;
        if (changes.trialsOffered !== undefined) set.trialsOffered = changes.trialsOffered;
        if (changes.trialDays !== undefined) set.trialDays = changes.trialDays;
        if (Object.keys(set).length)
          await tx
            .update(plans)
            .set({ ...set, updatedAt: sql`now()` })
            .where(eq(plans.key, key));
        if (changes.features) {
          await tx.delete(planFeatures).where(eq(planFeatures.planKey, key));
          const wanted = inFeatureOrder(changes.features);
          if (wanted.length)
            await tx.insert(planFeatures).values(wanted.map((featureKey) => ({ planKey: key, featureKey })));
        }
      });
    },
    async updateFeature(key, changes) {
      const set: Partial<typeof features.$inferInsert> = {};
      if (changes.name !== undefined) set.name = changes.name;
      if (changes.description !== undefined) set.description = changes.description;
      if (Object.keys(set).length) await db.update(features).set(set).where(eq(features.key, key));
    },
    async setPreviewAllPro(on) {
      await db
        .insert(appSettings)
        .values({ key: PREVIEW, value: on })
        .onConflictDoUpdate({ target: appSettings.key, set: { value: on, updatedAt: sql`now()` } });
    },
    async subscription(providerId) {
      const [row] = await db
        .select()
        .from(providerSubscriptions)
        .where(eq(providerSubscriptions.providerId, providerId));
      return row ? toSubscription(row) : null;
    },
    async subscriptions() {
      return (await db.select().from(providerSubscriptions)).map(toSubscription);
    },
    async setSubscription(providerId, change) {
      const values = {
        planKey: change.plan,
        status: change.status,
        trialEndsAt: change.status === "trialing" && change.trialEndsAt ? new Date(change.trialEndsAt) : null,
        setBy: change.setBy,
        setAt: new Date(change.setAt),
        note: change.note ?? null,
      };
      const [row] = await db
        .insert(providerSubscriptions)
        .values({ providerId, ...values })
        .onConflictDoUpdate({ target: providerSubscriptions.providerId, set: values })
        .returning();
      return toSubscription(row!);
    },
    async clearSubscription(providerId) {
      await db.delete(providerSubscriptions).where(eq(providerSubscriptions.providerId, providerId));
    },
  };
}

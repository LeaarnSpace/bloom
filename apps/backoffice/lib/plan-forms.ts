import {
  FEATURE_TEXT_MAX,
  inFeatureOrder,
  isPlanKey,
  PLAN_NAME_MAX,
  TRIAL_DAYS_MAX,
  type PlanChanges,
  type PlanKey,
  type SubscriptionChange,
} from "@bloom/core";

// Checks the back office's plan forms (Plans page, a provider's plan). Pure,
// so it can be tested without the app.

type Parsed<T> = { ok: true; value: T } | { ok: false; error: string };

const text = (formData: FormData, name: string) => String(formData.get(name) ?? "").trim();

/** Whole naira: "7,500" or "₦7500". Blank is no price. */
function naira(raw: string): number | null | "bad" {
  const digits = raw.replace(/[₦,\s]/g, "");
  if (!digits) return null;
  if (!/^\d{1,8}$/.test(digits)) return "bad";
  return Number(digits);
}

function days(raw: string): number | "bad" {
  if (!/^\d{1,3}$/.test(raw)) return "bad";
  const n = Number(raw);
  return n > TRIAL_DAYS_MAX ? "bad" : n;
}

export function parsePlanForm(key: PlanKey, formData: FormData): Parsed<PlanChanges> {
  const name = text(formData, "name");
  if (!name) return { ok: false, error: "Give the plan a name." };
  if (name.length > PLAN_NAME_MAX) return { ok: false, error: `Keep the name under ${PLAN_NAME_MAX} characters.` };
  const priceMonthly = naira(text(formData, "priceMonthly"));
  const priceYearly = naira(text(formData, "priceYearly"));
  if (priceMonthly === "bad" || priceYearly === "bad") return { ok: false, error: "Enter prices in whole naira." };
  const changes: PlanChanges = {
    name,
    priceMonthly,
    priceYearly,
    features: inFeatureOrder(formData.getAll("feature").map(String)),
  };
  // Free has no trial. A length is needed only when trials are on; one typed
  // while they're off is kept for when they're turned on.
  if (key !== "free") {
    const trialsOffered = formData.get("trialsOffered") === "on";
    const raw = text(formData, "trialDays");
    const trialDays = raw ? days(raw) : 0;
    if (trialDays === "bad" || (trialsOffered && trialDays < 1))
      return { ok: false, error: `Enter a trial length from 1 to ${TRIAL_DAYS_MAX} days.` };
    changes.trialsOffered = trialsOffered;
    changes.trialDays = trialDays;
  }
  return { ok: true, value: changes };
}

export function parseFeatureForm(formData: FormData): Parsed<{ name: string; description: string }> {
  const name = text(formData, "name");
  const description = text(formData, "description");
  if (!name) return { ok: false, error: "Give the feature a name." };
  if (name.length > FEATURE_TEXT_MAX || description.length > FEATURE_TEXT_MAX)
    return { ok: false, error: `Keep it under ${FEATURE_TEXT_MAX} characters.` };
  return { ok: true, value: { name, description } };
}

/** What to do with one provider's plan: back to Free, or a plan (as a trial or not). */
export type ProviderPlanChoice =
  | { kind: "free"; note?: string }
  | { kind: "plan"; change: Omit<SubscriptionChange, "setBy" | "setAt" | "trialEndsAt">; trialDays?: number };

export function parseProviderPlanForm(formData: FormData): Parsed<ProviderPlanChoice> {
  const choice = text(formData, "choice");
  const note = text(formData, "note").slice(0, 300) || undefined;
  if (choice === "free") return { ok: true, value: { kind: "free", note } };
  const [plan, mode] = choice.split(":");
  if (!isPlanKey(plan) || plan === "free" || (mode !== "trial" && mode !== "active"))
    return { ok: false, error: "Choose a plan." };
  if (mode === "active") return { ok: true, value: { kind: "plan", change: { plan, status: "active", note } } };
  const trialDays = days(text(formData, "trialDays"));
  if (trialDays === "bad" || trialDays < 1)
    return { ok: false, error: `Enter a trial length from 1 to ${TRIAL_DAYS_MAX} days.` };
  return { ok: true, value: { kind: "plan", change: { plan, status: "trialing", note }, trialDays } };
}

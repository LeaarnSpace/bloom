"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { refreshSite } from "@bloom/next-app/site-refresh";
import { requireAdmin } from "@/lib/auth";
import { parseProviderPlanForm } from "@/lib/plan-forms";
import { parseProviderChanges } from "@/lib/provider-input";
import { alreadyDecided, parseDecision } from "@/lib/review";
import { parseDeactivation, parseRetentionForm, parseRiskChange } from "@/lib/account-input";
import {
  anonymiseDueAccounts,
  changeRiskStatus,
  deactivateAccount,
  reactivateAccount,
  findPlan,
  syncProviderPictures,
  trialEnd,
  trialOffer,
  formFailure,
  formValues,
  type FormState,
} from "@bloom/core";
import { locations, services } from "@/services";
import { logDecision } from "../_components/decide";
import type { PlanFormState } from "../plans/actions";

const providerPath = (id: string) => `/providers/${encodeURIComponent(id)}`;

// Approving or saving a deactivated provider would put its logo back on the
// public bucket, so both wait until it is reactivated.
const DEACTIVATED = "This provider is deactivated. Reactivate it under Account risk first.";

export async function reviewProvider(id: string, state: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const parsed = parseDecision(formData);
  if (!parsed.ok) return formFailure(state, { errors: { note: parsed.error }, values: formValues(formData) });
  const current = await services.providers.getById(id);
  if (!current) return formFailure(state, { message: "This provider no longer exists." });
  if (current.deletedAt) return formFailure(state, { message: DEACTIVATED });
  const repeat = alreadyDecided(current.status, parsed.decision);
  if (repeat) return formFailure(state, { message: repeat });

  const provider = await services.providers.review(id, parsed.decision);
  if (!provider) return formFailure(state, { message: "This provider no longer exists." });
  await syncProviderPictures(services, provider);
  await logDecision(admin, "provider", id, parsed.decision);
  refreshSite("activities");
  redirect(`${providerPath(id)}?decided=${parsed.decision.status}`);
}

// Corrects profile details. Doesn't change the approval status.
export async function updateProvider(id: string, state: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const values = formValues(formData);
  const [current, areas] = await Promise.all([services.providers.getById(id), locations().all()]);
  if (!current) return formFailure(state, { message: "This provider no longer exists.", values });
  if (current.deletedAt) return formFailure(state, { message: DEACTIVATED, values });
  const parsed = parseProviderChanges(formData, areas);
  if (!parsed.ok)
    return formFailure(state, { message: "Check the highlighted fields.", errors: parsed.errors, values });
  const provider = await services.providers.update(id, parsed.changes);
  if (!provider) return formFailure(state, { message: "This provider no longer exists.", values });
  refreshSite("activities");
  redirect(`${providerPath(id)}?saved=1`);
}

// "Delete provider": deactivates the provider and its accounts with a reason
// and a risk status (core deactivateAccount). Nothing is deleted.
export async function deactivateProvider(id: string, state: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const parsed = parseDeactivation(formData);
  if (!parsed.ok) return formFailure(state, { errors: parsed.errors, values: formValues(formData) });
  const provider = await services.providers.getById(id);
  if (!provider) return formFailure(state, { message: "This provider no longer exists." });
  if (provider.deletedAt) return formFailure(state, { message: "This provider is already deactivated." });
  await deactivateAccount(services, { providerId: id }, { ...parsed.value, by: admin.email });
  refreshSite("activities");
  revalidatePath("/providers");
  redirect(`${providerPath(id)}?deactivated=1`);
}

/** What the account risk panel shows after a save. */
export interface RiskFormState extends FormState {
  // A newer account signs in with this deactivated account's old email.
  emailInUse?: { email?: string; providerId?: string };
}

// Changes the risk status of the provider's accounts, with a note for the log.
export async function setProviderRisk(id: string, state: RiskFormState, formData: FormData): Promise<RiskFormState> {
  const admin = await requireAdmin();
  const parsed = parseRiskChange(formData);
  if (!parsed.ok) return formFailure(state, { errors: parsed.errors, values: formValues(formData) });
  const result = await changeRiskStatus(services, id, { ...parsed.value, by: admin.email });
  if (!result.ok)
    return formFailure(state, {
      message:
        result.reason === "unchanged"
          ? "The account already has that status."
          : "This provider has no sign-in account.",
      values: formValues(formData),
    });
  // Some statuses take a provider off the site.
  refreshSite("activities");
  revalidatePath(providerPath(id));
  revalidatePath("/providers");
  const holder = result.emailInUse;
  return {
    savedAt: Date.now(),
    emailInUse: holder && { email: holder.email, providerId: holder.providerId },
  };
}

// Brings a deactivated provider back, unless its email is now someone else's.
export async function reactivateProvider(id: string, state: RiskFormState): Promise<RiskFormState> {
  const admin = await requireAdmin();
  const result = await reactivateAccount(services, id, admin.email);
  if (result.ok) {
    refreshSite("activities");
    revalidatePath("/providers");
    redirect(`${providerPath(id)}?reactivated=1`);
  }
  if (result.reason === "email_taken")
    return {
      ...formFailure(state, {
        message: `Can’t reactivate: a newer account now signs in with ${result.holder.email}. Each email can only be on one account.`,
      }),
      emailInUse: { email: result.holder.email, providerId: result.holder.providerId },
    };
  return formFailure(state, {
    message:
      result.reason === "anonymised"
        ? "Can’t reactivate: this account’s personal details were removed after the retention period."
        : "This provider isn’t deactivated.",
  });
}

export interface RetentionFormState extends FormState {
  done?: string;
}

// How many days deactivated CLEAR accounts keep their personal details.
export async function saveRetentionDays(state: RetentionFormState, formData: FormData): Promise<RetentionFormState> {
  const admin = await requireAdmin();
  const parsed = parseRetentionForm(formData);
  if (!parsed.ok) return formFailure(state, { errors: parsed.errors, values: formValues(formData) });
  await services.accounts.setRetentionDays(parsed.value, admin.email);
  revalidatePath("/providers");
  return { done: "Saved", values: { days: String(parsed.value) } };
}

// "Run clean-up now": the same job as the daily cron.
export async function runRetentionNow(): Promise<RetentionFormState> {
  await requireAdmin();
  const count = await anonymiseDueAccounts(services);
  revalidatePath("/providers");
  return {
    done: count
      ? `Removed personal details from ${count} account${count === 1 ? "" : "s"}.`
      : "Nothing to clean up: no accounts are due.",
  };
}

// Puts a provider on Free, a plan, or a trial of one. The provider app reads
// it on their next page.
export async function setProviderPlan(id: string, _state: PlanFormState, formData: FormData): Promise<PlanFormState> {
  const admin = await requireAdmin();
  if (!(await services.providers.getById(id))) return { error: "This provider no longer exists." };
  const parsed = parseProviderPlanForm(formData);
  if (!parsed.ok) return { error: parsed.error };
  const choice = parsed.value;
  if (choice.kind === "plan" && choice.change.status === "trialing") {
    const plan = findPlan(await services.plans.catalog(), choice.change.plan);
    if (!plan || !trialOffer(plan)) return { error: "This plan has no free trial. Turn trials on in Plans first." };
  }
  if (choice.kind === "free") await services.plans.clearSubscription(id);
  else {
    const now = new Date();
    await services.plans.setSubscription(id, {
      ...choice.change,
      trialEndsAt: choice.trialDays ? trialEnd(now, choice.trialDays) : undefined,
      setBy: admin.email,
      setAt: now.toISOString(),
    });
  }
  revalidatePath(providerPath(id));
  revalidatePath("/providers");
  return { done: "Saved" };
}

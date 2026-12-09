"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { failure, formValues, type FormState } from "@/lib/form";
import { parseProviderPlanForm } from "@/lib/plan-forms";
import { parseProviderProfile } from "@/lib/provider-input";
import { alreadyDecided, parseDecision } from "@/lib/review";
import { listingUploads, providerUploads, removeUpload, syncProviderPictures, trialEnd, trialOffer } from "@bloom/core";
import { services } from "@/services";
import { logDecision } from "../_components/decide";
import type { PlanFormState } from "../plans/actions";

const providerPath = (id: string) => `/providers/${encodeURIComponent(id)}`;

export async function reviewProvider(id: string, state: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const parsed = parseDecision(formData);
  if (!parsed.ok) return failure(state, { fieldErrors: { note: parsed.error }, values: formValues(formData) });
  const current = await services.providers.getById(id);
  if (!current) return failure(state, { error: "This provider no longer exists." });
  const repeat = alreadyDecided(current.status, parsed.decision);
  if (repeat) return failure(state, { error: repeat });

  const provider = await services.providers.review(id, parsed.decision);
  if (!provider) return failure(state, { error: "This provider no longer exists." });
  await syncProviderPictures(services, provider);
  await logDecision(admin, "provider", id, parsed.decision);
  redirect(`${providerPath(id)}?decided=${parsed.decision.status}`);
}

// Corrects profile details. Doesn't change the approval status.
export async function updateProvider(id: string, state: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const values = formValues(formData);
  const parsed = parseProviderProfile(formData);
  if (!parsed.ok) return failure(state, { error: "Check the highlighted fields.", fieldErrors: parsed.errors, values });
  const provider = await services.providers.update(id, parsed.changes);
  if (!provider) return failure(state, { error: "This provider no longer exists.", values });
  redirect(`${providerPath(id)}?saved=1`);
}

// Deletes the provider and their listings, so no listing is left without an owner.
export async function deleteProvider(id: string) {
  await requireAdmin();
  const provider = await services.providers.getById(id);
  if (provider) {
    const listings = await services.listings.listByProvider(id);
    await Promise.all(listings.map((l) => services.listings.remove(l.id)));
    await services.providers.remove(id);
    const files = [...providerUploads(provider), ...listings.flatMap(listingUploads)];
    await Promise.all(files.map((f) => removeUpload(services, f)));
  }
  redirect(`/providers?status=all&deleted=${encodeURIComponent(provider?.name ?? "Provider")}`);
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
    const plan = (await services.plans.catalog()).plans.find((p) => p.key === choice.change.plan);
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

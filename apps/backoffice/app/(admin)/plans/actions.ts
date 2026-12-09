"use server";

import { revalidatePath } from "next/cache";
import { isFeatureKey, isPlanKey } from "@bloom/core";
import { requireAdmin } from "@/lib/auth";
import { parseFeatureForm, parsePlanForm } from "@/lib/plan-forms";
import { services } from "@/services";

export interface PlanFormState {
  error?: string;
  done?: string;
}

// The provider app reads plans on every request, so saving here changes what
// providers see straight away.

export async function setPreview(on: boolean) {
  await requireAdmin();
  await services.plans.setPreviewAllPro(on);
  revalidatePath("/", "layout");
}

export async function savePlan(key: string, _state: PlanFormState, formData: FormData): Promise<PlanFormState> {
  await requireAdmin();
  if (!isPlanKey(key)) return { error: "This plan no longer exists." };
  const parsed = parsePlanForm(key, formData);
  if (!parsed.ok) return { error: parsed.error };
  await services.plans.updatePlan(key, parsed.value);
  revalidatePath("/", "layout");
  return { done: "Saved" };
}

export async function saveFeature(key: string, _state: PlanFormState, formData: FormData): Promise<PlanFormState> {
  await requireAdmin();
  if (!isFeatureKey(key)) return { error: "This feature no longer exists." };
  const parsed = parseFeatureForm(formData);
  if (!parsed.ok) return { error: parsed.error };
  await services.plans.updateFeature(key, parsed.value);
  revalidatePath("/plans");
  return { done: "Saved" };
}

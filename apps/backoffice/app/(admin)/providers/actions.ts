"use server";

import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { failure, formValues, type FormState } from "@/lib/form";
import { parseProviderProfile } from "@/lib/provider-input";
import { alreadyDecided, parseDecision } from "@/lib/review";
import { listingUploads, providerUploads, removeUpload, syncProviderPictures } from "@bloom/core";
import { services } from "@/services";
import { logDecision } from "../_components/decide";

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

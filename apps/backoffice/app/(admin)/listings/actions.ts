"use server";

import { redirect } from "next/navigation";
import { missingListingSteps, removeUpload, syncListingPictures, type Listing } from "@bloom/core";
import { requireAdmin } from "@/lib/auth";
import { failure, formValues, text, type FormState } from "@/lib/form";
import { parseListingInput } from "@/lib/listing-input";
import { STEP_LABELS } from "@/lib/listing-labels";
import { alreadyDecided, parseDecision } from "@/lib/review";
import { services } from "@/services";
import { logDecision } from "../_components/decide";

const listingPath = (id: string) => `/listings/${encodeURIComponent(id)}`;

export async function reviewListing(id: string, state: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const parsed = parseDecision(formData);
  if (!parsed.ok) return failure(state, { fieldErrors: { note: parsed.error }, values: formValues(formData) });

  const listing = await services.listings.getById(id);
  if (!listing) return failure(state, { error: "This listing no longer exists." });
  // Drafts are private to the provider until they submit them.
  if (listing.status === "draft")
    return failure(state, { error: "This listing is still a draft. The provider has to submit it first." });
  const repeat = alreadyDecided(listing.status, parsed.decision);
  if (repeat) return failure(state, { error: repeat });
  if (parsed.decision.status === "approved") {
    const missing = missingListingSteps(listing);
    if (missing.length)
      return failure(state, { error: `Can’t approve yet. Missing: ${missing.map((m) => STEP_LABELS[m]).join(", ")}.` });
  }

  const reviewed = await services.listings.review(id, parsed.decision);
  if (reviewed) await syncListingPictures(services, reviewed);
  await logDecision(admin, "listing", id, parsed.decision);
  redirect(`${listingPath(id)}?decided=${parsed.decision.status}`);
}

// Creates a listing for a chosen provider (listingId null) or edits one.
// New listings and edits wait in the queue unless the admin approves now.
export async function saveListing(listingId: string | null, state: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const values = formValues(formData);

  const existing = listingId ? await services.listings.getById(listingId) : null;
  if (listingId && !existing) return failure(state, { error: "This listing no longer exists.", values });
  const providerId = existing?.providerId ?? text(formData, "providerId");
  const provider = providerId ? await services.providers.getById(providerId) : null;
  if (!provider)
    return failure(state, {
      error: "Check the highlighted fields.",
      fieldErrors: { providerId: "Choose the provider this listing belongs to." },
      values,
    });

  const parsed = parseListingInput(formData, existing ?? undefined);
  if (!parsed.ok) return failure(state, { error: "Check the highlighted fields.", fieldErrors: parsed.errors, values });
  const approve = formData.get("approve") === "on";
  const missing = missingListingSteps(parsed.input);
  if (approve && missing.length) {
    const error = `To approve now, complete: ${missing.map((m) => STEP_LABELS[m]).join(", ")}.`;
    return failure(state, { error, fieldErrors: { approve: error }, values });
  }

  let saved: Listing | null;
  if (existing) saved = await services.listings.update(existing.id, parsed.input);
  else saved = await services.listings.create(provider.id, parsed.input);
  if (!saved) return failure(state, { error: "This listing no longer exists.", values });

  if (approve) {
    const decision = { status: "approved" as const, note: "Uploaded by the Bloom team." };
    saved = (await services.listings.review(saved.id, decision)) ?? saved;
    await logDecision(admin, "listing", saved.id, decision);
  }
  // An edit without approval sends the listing back to the queue: cover off the public site.
  await syncListingPictures(services, saved);
  redirect(`${listingPath(saved.id)}?saved=1`);
}

export async function deleteListing(id: string) {
  await requireAdmin();
  const listing = await services.listings.getById(id);
  await services.listings.remove(id);
  // The price list stays when a provider deletes a listing (enquiry chats link
  // to it); here the team removes the listing outright, so its cover goes.
  await removeUpload(services, listing?.cover);
  redirect(`/listings?status=all&deleted=${encodeURIComponent(listing?.title ?? "Listing")}`);
}

"use server";

import { redirect } from "next/navigation";
import {
  missingListingSteps,
  removeUpload,
  syncListingPictures,
  type Listing,
  formFailure,
  formValues,
  formText as text,
  type FormState,
  LISTING_STEP_LABELS,
} from "@bloom/core";
import { refreshSite } from "@bloom/next-app/site-refresh";
import { requireAdmin } from "@/lib/auth";
import { parseListingInput } from "@/lib/listing-input";
import { alreadyDecided, parseDecision } from "@/lib/review";
import { locations, services } from "@/services";
import { logDecision } from "../_components/decide";

const listingPath = (id: string) => `/listings/${encodeURIComponent(id)}`;

// Approving or saving would put the cover back on the public bucket while the
// provider's profile is off Bloom.
// Only approved listings are public, so the site is refreshed only when one
// was or becomes approved.
const refreshIfPublic = (...statuses: (string | undefined)[]) => {
  if (statuses.includes("approved")) refreshSite("activities");
};

const PROVIDER_DEACTIVATED = "This listing’s provider is deactivated. Reactivate the provider first.";

export async function reviewListing(id: string, state: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const parsed = parseDecision(formData);
  if (!parsed.ok) return formFailure(state, { errors: { note: parsed.error }, values: formValues(formData) });

  const listing = await services.listings.getById(id);
  if (!listing) return formFailure(state, { message: "This listing no longer exists." });
  const provider = await services.providers.getById(listing.providerId);
  if (provider?.deletedAt) return formFailure(state, { message: PROVIDER_DEACTIVATED });
  // Drafts are private to the provider until they submit them.
  if (listing.status === "draft")
    return formFailure(state, { message: "This listing is still a draft. The provider has to submit it first." });
  const repeat = alreadyDecided(listing.status, parsed.decision);
  if (repeat) return formFailure(state, { message: repeat });
  if (parsed.decision.status === "approved") {
    const missing = missingListingSteps(listing);
    if (missing.length)
      return formFailure(state, {
        message: `Can’t approve yet. Missing: ${missing.map((m) => LISTING_STEP_LABELS[m]).join(", ")}.`,
      });
  }

  const reviewed = await services.listings.review(id, parsed.decision);
  if (reviewed) await syncListingPictures(services, reviewed);
  await logDecision(admin, "listing", id, parsed.decision);
  refreshIfPublic(listing.status, reviewed?.status);
  redirect(`${listingPath(id)}?decided=${parsed.decision.status}`);
}

// Creates a listing for a chosen provider (listingId null) or edits one.
// New listings and edits wait in the queue unless the admin approves now.
export async function saveListing(listingId: string | null, state: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const values = formValues(formData);

  const existing = listingId ? await services.listings.getById(listingId) : null;
  if (listingId && !existing) return formFailure(state, { message: "This listing no longer exists.", values });
  const providerId = existing?.providerId ?? text(formData, "providerId");
  const [provider, areas] = await Promise.all([
    providerId ? services.providers.getById(providerId) : null,
    locations().all(),
  ]);
  if (!provider)
    return formFailure(state, {
      message: "Check the highlighted fields.",
      errors: { providerId: "Choose the provider this listing belongs to." },
      values,
    });
  if (provider.deletedAt) return formFailure(state, { message: PROVIDER_DEACTIVATED, values });

  const parsed = parseListingInput(formData, areas, existing ?? undefined);
  if (!parsed.ok)
    return formFailure(state, { message: "Check the highlighted fields.", errors: parsed.errors, values });
  const approve = formData.get("approve") === "on";
  const missing = missingListingSteps(parsed.input);
  if (approve && missing.length) {
    const error = `To approve now, complete: ${missing.map((m) => LISTING_STEP_LABELS[m]).join(", ")}.`;
    return formFailure(state, { message: error, errors: { approve: error }, values });
  }

  let saved: Listing | null;
  if (existing) saved = await services.listings.update(existing.id, parsed.input);
  else saved = await services.listings.create(provider.id, parsed.input);
  if (!saved) return formFailure(state, { message: "This listing no longer exists.", values });

  if (approve) {
    const decision = { status: "approved" as const, note: "Uploaded by the Bloom team." };
    saved = (await services.listings.review(saved.id, decision)) ?? saved;
    await logDecision(admin, "listing", saved.id, decision);
  }
  // An edit without approval sends the listing back to the queue: cover off the public site.
  await syncListingPictures(services, saved);
  refreshIfPublic(existing?.status, saved.status);
  redirect(`${listingPath(saved.id)}?saved=1`);
}

export async function deleteListing(id: string) {
  await requireAdmin();
  const listing = await services.listings.getById(id);
  await services.listings.remove(id);
  // The price list stays when a provider deletes a listing (enquiry chats link
  // to it); here the team removes the listing outright, so its cover goes.
  await removeUpload(services, listing?.cover);
  refreshIfPublic(listing?.status);
  redirect(`/listings?status=all&deleted=${encodeURIComponent(listing?.title ?? "Listing")}`);
}

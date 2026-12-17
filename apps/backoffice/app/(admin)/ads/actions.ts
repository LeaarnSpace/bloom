"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import {
  creativeChanged,
  deleteAdImage,
  storeAdImage,
  syncAdImage,
  type AdInput,
  formFailure,
  formValues,
  type FormState,
} from "@bloom/core";
import { adImageVariants, UnreadableImageError } from "@bloom/media";
import { refreshSite } from "@bloom/next-app/site-refresh";
import { requireAdmin } from "@/lib/auth";
import { quietly } from "@/lib/quietly";
import { parseAdForm } from "@/lib/ad-input";
import { alreadyDecided, parseDecision } from "@/lib/review";
import { adServices } from "@/services";
import { logDecision } from "../_components/decide";

const adPath = (id: string) => `/ads/${encodeURIComponent(id)}`;

// The site only shows approved ads, so a picture left behind by a clean-up is
// never linked: log it rather than fail the action.
const AD_CLEAN_UP = "Ad picture clean-up failed";

// The site serves approved ads (and paused ones still open on a page), so it is
// refreshed only when an ad was or becomes one of those.
const refreshIfPublic = (...statuses: (string | undefined)[]) => {
  if (statuses.some((s) => s === "approved" || s === "paused")) refreshSite("ads");
};

// Pictures: every upload is kept privately (original plus small WebP copies);
// an approved ad's copies are also published to the CDN bucket, and taken off
// it again when the ad stops being approved. Approval publishes first, so an
// ad is never approved without its picture online.

// Creates an ad (adId null) or edits one. New ads wait for approval. Changing
// the picture, its description or the link of an approved ad sends it back
// for review, so nothing reaches parents unchecked.

export async function saveAd(adId: string | null, state: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const values = formValues(formData);
  const services = adServices();
  const { ads } = services;
  const existing = adId ? await ads.getById(adId) : null;
  if (adId && !existing) return formFailure(state, { message: "This ad no longer exists.", values });

  const parsed = parseAdForm(formData, !!existing);
  if (!parsed.ok)
    return formFailure(state, { message: "Check the highlighted fields.", errors: parsed.errors, values });

  const { input: fields, image } = parsed;
  let newImageKey: string | undefined;
  if (image) {
    const bytes = new Uint8Array(await image.arrayBuffer());
    try {
      const variants = await adImageVariants(bytes);
      newImageKey = await storeAdImage(services.files, `ads/${randomUUID()}`, {
        original: { name: image.name, contentType: image.type, bytes },
        variants,
      });
    } catch (error) {
      const unreadable = error instanceof UnreadableImageError;
      if (!unreadable) console.error("Ad picture upload failed", error);
      return formFailure(state, {
        message: unreadable
          ? "Check the highlighted fields."
          : "The picture couldn’t be uploaded. Try again in a moment.",
        errors: {
          image: unreadable ? "This file couldn’t be read as a picture. Try another." : "Choose the picture again.",
        },
        values,
      });
    }
  }
  const input: AdInput = { ...fields, imageKey: newImageKey ?? existing!.imageKey };

  if (!existing) {
    // New ads wait for approval: nothing public changes.
    const created = await ads.create(input);
    redirect(`${adPath(created.id)}?saved=1`);
  }

  const resubmitted =
    existing.status !== "pending" && existing.status !== "rejected" && creativeChanged(existing, input);
  const saved = await ads.update(existing.id, input, { needsReview: resubmitted });
  if (!saved) {
    if (newImageKey) await deleteAdImage(services, newImageKey);
    return formFailure(state, { message: "This ad no longer exists.", values });
  }
  // The old picture is no longer used by anything; going back to review takes
  // the ad off the CDN.
  if (newImageKey) await quietly(deleteAdImage(services, existing.imageKey), AD_CLEAN_UP);
  else if (resubmitted) await quietly(syncAdImage(services, saved), AD_CLEAN_UP);
  refreshIfPublic(existing.status, saved.status);
  redirect(`${adPath(saved.id)}?saved=${resubmitted ? "review" : "1"}`);
}

export async function reviewAd(id: string, state: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const parsed = parseDecision(formData, "team");
  if (!parsed.ok) return formFailure(state, { errors: { note: parsed.error }, values: formValues(formData) });
  const services = adServices();
  const ad = await services.ads.getById(id);
  if (!ad) return formFailure(state, { message: "This ad no longer exists." });
  const repeat = alreadyDecided(ad.status, parsed.decision);
  if (repeat) return formFailure(state, { message: repeat });
  if (parsed.decision.status === "approved") {
    try {
      await syncAdImage(services, { status: "approved", imageKey: ad.imageKey });
    } catch (error) {
      console.error("Publishing ad picture failed", error);
      return formFailure(state, { message: "The picture couldn’t be published. Try approving again in a moment." });
    }
  }
  const saved = await services.ads.review(id, parsed.decision);
  if (!saved) return formFailure(state, { message: "This ad no longer exists." });
  if (saved.status !== "approved") await quietly(syncAdImage(services, saved), AD_CLEAN_UP);
  await logDecision(admin, "ad", id, parsed.decision);
  refreshIfPublic(ad.status, saved.status);
  redirect(`${adPath(id)}?decided=${parsed.decision.status}`);
}

export async function setAdPaused(id: string, paused: boolean) {
  const admin = await requireAdmin();
  const services = adServices();
  const ad = await services.ads.getById(id);
  if (!ad) redirect("/ads");
  // Only an approved ad can be paused and only a paused one resumed: a button
  // from a stale tab (the ad since rejected or sent back for review) does
  // nothing, so no picture goes public for an ad that isn't live.
  if (ad.status !== (paused ? "approved" : "paused")) redirect(`${adPath(id)}?stale=1`);
  // The picture stays public while paused (pages already open keep it, and
  // views and clicks still count); resuming makes sure it's published.
  if (!paused) await syncAdImage(services, ad);
  const saved = await services.ads.setPaused(id, paused);
  if (!saved) redirect("/ads");
  await logDecision(admin, "ad", id, { status: paused ? "paused" : "resumed" });
  refreshSite("ads");
  redirect(`${adPath(id)}?decided=${paused ? "paused" : "resumed"}`);
}

// Deletes the ad, its counts and its picture everywhere.
export async function deleteAd(id: string) {
  await requireAdmin();
  const services = adServices();
  const deleted = await services.ads.delete(id);
  if (deleted) await quietly(deleteAdImage(services, deleted.imageKey), AD_CLEAN_UP);
  refreshIfPublic(deleted?.status);
  redirect(`/ads?deleted=${encodeURIComponent(deleted?.name ?? "the ad")}`);
}

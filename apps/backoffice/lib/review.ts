import {
  PROVIDER_STATUSES,
  type EventStatus,
  type ListingStatus,
  type ProviderStatus,
  type ReviewDecision,
} from "@bloom/core";

// The states an admin decision moves between, shared by providers and listings.
export type ReviewStatus = ProviderStatus & ListingStatus;
export const REVIEW_STATUSES: readonly ReviewStatus[] = PROVIDER_STATUSES;
// Listings can also be drafts: private to the provider, never in the queue, so last.
export const LISTING_STATUS_TABS: readonly ListingStatus[] = [...REVIEW_STATUSES, "draft"];

// Tab and heading words for every reviewed record (providers, listings, events).
export const STATUS_LABELS: Record<ListingStatus | EventStatus, string> = {
  draft: "Drafts",
  pending: "Pending",
  approved: "Approved",
  rejected: "Rejected",
  removed: "Removed",
};

export function parseStatus(value: unknown): ReviewStatus | undefined {
  return REVIEW_STATUSES.find((s) => s === value);
}

export function parseListingStatus(value: unknown): ListingStatus | undefined {
  return LISTING_STATUS_TABS.find((s) => s === value);
}

export const NOTE_MAX = 500;

// A rejection must say why, because the note is what the provider sees.
export function parseDecision(
  formData: FormData,
  who = "provider",
): { ok: true; decision: ReviewDecision } | { ok: false; error: string } {
  const status = formData.get("decision");
  const note = String(formData.get("note") ?? "").trim();
  if (status !== "approved" && status !== "rejected") return { ok: false, error: "Choose approve or reject." };
  if (note.length > NOTE_MAX) return { ok: false, error: `Keep the note under ${NOTE_MAX} characters.` };
  if (status === "rejected" && !note)
    return { ok: false, error: `Add a note telling the ${who} why this was rejected.` };
  return { ok: true, decision: { status, note: note || undefined } };
}

/**
 * Why a decision can't be recorded again: the record already has that status.
 * Clicking Approve twice (or approving an approved event) changes nothing and
 * adds nothing to the history.
 */
export function alreadyDecided(currentStatus: string, decision: ReviewDecision): string | undefined {
  if (currentStatus !== decision.status) return undefined;
  return `This is already ${decision.status === "approved" ? "approved" : "rejected"}.`;
}

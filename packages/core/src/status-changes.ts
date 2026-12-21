import type {
  Listing,
  ListingInput,
  ListingStatus,
  Provider,
  ProviderInput,
  ProviderStatus,
  ReviewDecision,
} from "./domain";
import type { Enquiry, EnquiryMessage, EnquiryStatus, NewMessage, TrialDetails } from "./messaging";

// How listings, providers and enquiries change state. Pure: each takes the
// record and returns the next one; storage adapters only read and write.
// `now` is a UTC instant (ISO 8601 with "Z").

export const LISTING_STATUSES = [
  "draft",
  "pending",
  "approved",
  "rejected",
] as const satisfies readonly ListingStatus[];
export const PROVIDER_STATUSES = ["pending", "approved", "rejected"] as const satisfies readonly ProviderStatus[];

// Listings

export function newListing(
  id: string,
  providerId: string,
  input: ListingInput,
  status: "draft" | "pending",
  now: string,
): Listing {
  return { ...input, id, providerId, status, createdAt: now, updatedAt: now };
}

/** An edit sends the listing back for review; a draft stays a draft. */
export function listingEdited(listing: Listing, input: ListingInput, now: string): Listing {
  return {
    ...listing,
    ...input,
    status: listing.status === "draft" ? "draft" : "pending",
    reviewNote: undefined,
    updatedAt: now,
  };
}

/** Drafts and rejected listings go to the review queue; anything else is unchanged. */
export function listingSubmitted(listing: Listing, now: string): Listing {
  return listing.status === "draft" || listing.status === "rejected"
    ? { ...listing, status: "pending", reviewNote: undefined, updatedAt: now }
    : listing;
}

/**
 * Without its uploads (pictures, price list), for removing personal data. Not an
 * edit: the status, review note and updatedAt stay as they were.
 */
export function listingFilesRemoved({ cover: _c, photos: _ph, priceList: _p, ...listing }: Listing): Listing {
  return listing;
}

export function listingPaused(listing: Listing, paused: boolean, now: string): Listing {
  return { ...listing, pausedAt: paused ? now : undefined };
}

export function listingReviewed(listing: Listing, { status, note }: ReviewDecision): Listing {
  return { ...listing, status, reviewNote: note };
}

// Providers

/** New providers start "pending". */
export function newProvider(id: string, slug: string, input: ProviderInput, now: string): Provider {
  return { ...input, id, slug, status: "pending", createdAt: now };
}

export function providerReviewed(provider: Provider, { status, note }: ReviewDecision): Provider {
  return { ...provider, status, reviewNote: note };
}

/** The slug is kept on rename so links parents already have keep working. */
export function providerEdited(provider: Provider, changes: Partial<ProviderInput>): Provider {
  return { ...provider, ...changes };
}

/** Back to "pending" so admins check the new details. */
export function providerSubmittedForVerification(provider: Provider, now: string): Provider {
  return { ...provider, status: "pending", reviewNote: undefined, verificationSubmittedAt: now };
}

/** Publishing twice keeps the first date. */
export function providerPublished(provider: Provider, now: string): Provider {
  return provider.publishedAt ? provider : { ...provider, publishedAt: now };
}

// Enquiries

export function providerMessage(
  id: string,
  { body, kind = "message", attachment }: NewMessage,
  at: string,
): EnquiryMessage {
  return { id, from: "provider", kind, body, attachment, at };
}

function posted(enquiry: Enquiry, message: EnquiryMessage, status: EnquiryStatus): Enquiry {
  return { ...enquiry, status, messages: [...enquiry.messages, message], updatedAt: message.at };
}

/** A reply waits on the parent, unless a trial is already agreed. */
export function enquiryReplied(enquiry: Enquiry, message: EnquiryMessage): Enquiry {
  return posted(enquiry, message, enquiry.status === "trial_agreed" ? "trial_agreed" : "awaiting_parent");
}

export function enquiryTrialAgreed(enquiry: Enquiry, trial: TrialDetails, message: EnquiryMessage): Enquiry {
  return { ...posted(enquiry, message, "trial_agreed"), trial };
}

/** One follow-up per enquiry: null when it was already sent. */
export function enquiryFollowedUp(enquiry: Enquiry, message: EnquiryMessage): Enquiry | null {
  if (enquiry.followUpSentAt) return null;
  return { ...posted(enquiry, message, "awaiting_parent"), followUpSentAt: message.at };
}

export function enquiryStatusSet(enquiry: Enquiry, status: EnquiryStatus, now: string): Enquiry {
  return { ...enquiry, status, updatedAt: now };
}

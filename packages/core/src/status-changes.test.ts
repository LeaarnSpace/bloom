import { describe, expect, it } from "vitest";
import type { Listing, Provider } from "./domain";
import type { Enquiry, EnquiryMessage } from "./messaging";
import { uniqueSlug, slugify } from "./slug";
import {
  enquiryFollowedUp,
  enquiryReplied,
  enquiryStatusSet,
  enquiryTrialAgreed,
  listingEdited,
  listingPaused,
  listingReviewed,
  listingSubmitted,
  newListing,
  newProvider,
  providerEdited,
  providerMessage,
  providerPublished,
  providerReviewed,
  providerSubmittedForVerification,
} from "./status-changes";

const T0 = "2026-12-01T09:00:00.000Z";
const NOW = "2026-12-10T12:00:00.000Z";

const input = {
  title: "Swim",
  description: "Lessons",
  category: "sports",
  city: "Lagos",
  location: { lat: 0, lng: 0 },
};
const listing = (over: Partial<Listing> = {}): Listing => ({ ...newListing("l1", "p1", input, "draft", T0), ...over });

describe("listing changes", () => {
  it("creates with both timestamps", () => {
    expect(newListing("l1", "p1", input, "pending", T0)).toMatchObject({
      id: "l1",
      providerId: "p1",
      status: "pending",
      createdAt: T0,
      updatedAt: T0,
    });
  });

  it("an edit keeps a draft a draft and sends anything else back for review", () => {
    expect(listingEdited(listing(), { ...input, title: "Swim 2" }, NOW)).toMatchObject({
      status: "draft",
      title: "Swim 2",
      updatedAt: NOW,
    });
    for (const status of ["approved", "rejected", "pending"] as const) {
      const edited = listingEdited(listing({ status, reviewNote: "Fix" }), input, NOW);
      expect(edited.status).toBe("pending");
      expect(edited.reviewNote).toBeUndefined();
    }
  });

  it("submits drafts and rejected listings only", () => {
    expect(listingSubmitted(listing({ status: "rejected", reviewNote: "x" }), NOW)).toMatchObject({
      status: "pending",
      reviewNote: undefined,
      updatedAt: NOW,
    });
    const approved = listing({ status: "approved" });
    expect(listingSubmitted(approved, NOW)).toBe(approved);
  });

  it("pauses and unpauses", () => {
    const paused = listingPaused(listing(), true, NOW);
    expect(paused.pausedAt).toBe(NOW);
    expect(listingPaused(paused, false, NOW).pausedAt).toBeUndefined();
  });

  it("records a review", () => {
    expect(listingReviewed(listing({ status: "pending" }), { status: "rejected", note: "Blurry" })).toMatchObject({
      status: "rejected",
      reviewNote: "Blurry",
    });
  });
});

describe("provider changes", () => {
  const provider = (over: Partial<Provider> = {}): Provider => ({
    ...newProvider("p1", "swim", { name: "Swim", description: "", city: "Lagos", timeZone: "Africa/Lagos" }, T0),
    ...over,
  });

  it("starts pending", () => {
    expect(provider()).toMatchObject({ id: "p1", slug: "swim", status: "pending", createdAt: T0 });
  });

  it("keeps the slug on rename", () => {
    expect(providerEdited(provider(), { name: "Splash" })).toMatchObject({ name: "Splash", slug: "swim" });
  });

  it("reviews and resubmits", () => {
    const rejected = providerReviewed(provider(), { status: "rejected", note: "No CAC" });
    expect(rejected).toMatchObject({ status: "rejected", reviewNote: "No CAC" });
    expect(providerSubmittedForVerification(rejected, NOW)).toMatchObject({
      status: "pending",
      reviewNote: undefined,
      verificationSubmittedAt: NOW,
    });
  });

  it("keeps the first publish date", () => {
    const published = providerPublished(provider(), T0);
    expect(published.publishedAt).toBe(T0);
    expect(providerPublished(published, NOW)).toBe(published);
  });
});

describe("enquiry changes", () => {
  const enquiry = (over: Partial<Enquiry> = {}): Enquiry => ({
    id: "e1",
    providerId: "p1",
    listingId: "l1",
    parent: { name: "Ada", phoneVerified: true },
    status: "new",
    messages: [],
    createdAt: T0,
    updatedAt: T0,
    ...over,
  });
  const message = (kind?: EnquiryMessage["kind"]): EnquiryMessage => providerMessage("m1", { body: "Hi", kind }, NOW);

  it("builds a provider message, a plain message by default", () => {
    expect(message()).toEqual({
      id: "m1",
      from: "provider",
      kind: "message",
      body: "Hi",
      attachment: undefined,
      at: NOW,
    });
  });

  it("a reply waits on the parent unless a trial is agreed", () => {
    const replied = enquiryReplied(enquiry(), message());
    expect(replied).toMatchObject({ status: "awaiting_parent", updatedAt: NOW });
    expect(replied.messages).toHaveLength(1);
    expect(enquiryReplied(enquiry({ status: "trial_agreed" }), message()).status).toBe("trial_agreed");
  });

  it("agrees a trial", () => {
    const trial = { date: "2026-12-12", startTime: "10:00", durationMinutes: 60, venue: "Pool", whatToBring: "Towel" };
    expect(enquiryTrialAgreed(enquiry(), trial, message("trial"))).toMatchObject({ status: "trial_agreed", trial });
  });

  it("sends one follow-up only", () => {
    const followed = enquiryFollowedUp(enquiry(), message("follow_up"));
    expect(followed).toMatchObject({ status: "awaiting_parent", followUpSentAt: NOW });
    expect(enquiryFollowedUp(followed!, message("follow_up"))).toBeNull();
  });

  it("sets a status", () => {
    expect(enquiryStatusSet(enquiry(), "closed", NOW)).toMatchObject({ status: "closed", updatedAt: NOW });
  });
});

describe("slugs", () => {
  it("falls back when nothing is left", () => {
    expect(slugify("!!!", "provider")).toBe("provider");
    expect(slugify("Café Kids")).toBe("cafe-kids");
  });

  it("numbers taken slugs", () => {
    const taken = new Set(["swim", "swim-2"]);
    expect(uniqueSlug("swim", (s) => taken.has(s))).toBe("swim-3");
    expect(uniqueSlug("dance", (s) => taken.has(s))).toBe("dance");
  });
});

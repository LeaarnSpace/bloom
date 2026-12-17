import type { ReviewDecision } from "./domain";
import type { FileStorage } from "./files";
import type { LocalDate } from "./time";

// Sponsored ads: direct-sold creatives the Bloom team uploads in the back
// office and shows in fixed places ("slots") between start and end dates.
// Every ad is "pending" until someone at Bloom approves it, and is always
// labelled "Sponsored" where it shows. Views and clicks are counted per day.

export const AD_SLOTS = [
  {
    id: "events_listing",
    label: "What’s on: between Hot and the results",
    // The picture is shown at this shape (Figma "Rectangle 17", 882×437).
    width: 1764,
    height: 874,
  },
] as const;
export type AdSlot = (typeof AD_SLOTS)[number]["id"];

export const isAdSlot = (value: string): value is AdSlot => AD_SLOTS.some((s) => s.id === value);

export const AD_STATUSES = ["pending", "approved", "rejected", "paused"] as const;
export type AdStatus = (typeof AD_STATUSES)[number];

export interface AdInput {
  /** Internal name, e.g. "Mom & Baby Shop, December". */
  name: string;
  advertiser: string;
  slot: AdSlot;
  /** The uploaded picture (a FileStorage key). */
  imageKey: string;
  /** What the picture says, for screen readers. */
  altText: string;
  /** Where a click goes (https). */
  linkUrl: string;
  /** First and last day it shows, in Lagos time; inclusive. */
  startsOn: LocalDate;
  endsOn: LocalDate;
  /** The advertiser's contact. Never shown publicly. */
  contactEmail?: string;
  notes?: string;
}

export interface Ad extends AdInput {
  id: string;
  status: AdStatus;
  reviewNote?: string;
  // UTC instants.
  createdAt: string;
  updatedAt: string;
  reviewedAt?: string;
}

/** Where an ad stands today, for lists and badges (in the order lists show them). */
export const AD_STATES = ["live", "pending", "scheduled", "paused", "ended", "rejected"] as const;
export type AdState = (typeof AD_STATES)[number];

export function adState(ad: Pick<Ad, "status" | "startsOn" | "endsOn">, today: LocalDate): AdState {
  if (ad.status !== "approved") return ad.status;
  if (today < ad.startsOn) return "scheduled";
  if (today > ad.endsOn) return "ended";
  return "live";
}

export type AdEvent = "impression" | "click";

export interface AdDay {
  date: LocalDate;
  impressions: number;
  clicks: number;
}

export interface AdTotals {
  impressions: number;
  clicks: number;
}

/** Changing any of these on an approved ad sends it back for review. */
export const AD_CREATIVE_FIELDS = ["imageKey", "altText", "linkUrl"] as const satisfies readonly (keyof AdInput)[];

export function creativeChanged(before: AdInput, after: AdInput): boolean {
  return AD_CREATIVE_FIELDS.some((field) => before[field] !== after[field]);
}

/** Clicks per hundred views, e.g. "1.4%"; a dash before any views. */
export function clickRate({ impressions, clicks }: AdTotals): string {
  return impressions ? `${((clicks / impressions) * 100).toFixed(1)}%` : "–";
}

export interface AdRepository {
  /** New ads start "pending". */
  create(input: AdInput): Promise<Ad>;
  /**
   * Staff edits. The status stays as it is, unless `needsReview`: then the ad
   * goes back to "pending" (used when the picture or link changes).
   */
  update(id: string, input: AdInput, options?: { needsReview?: boolean }): Promise<Ad | null>;
  getById(id: string): Promise<Ad | null>;
  /** Every ad, newest first. */
  list(): Promise<Ad[]>;
  review(id: string, decision: ReviewDecision): Promise<Ad | null>;
  /** Pausing hides an approved ad; resuming shows it again. */
  setPaused(id: string, paused: boolean): Promise<Ad | null>;
  /** Deletes the ad and its counts; returns it so the caller can remove the picture. */
  delete(id: string): Promise<Ad | null>;
  /** Approved ads for a slot whose dates include `today`. */
  live(slot: AdSlot, today: LocalDate): Promise<Ad[]>;
}

export interface AdStats {
  /** Adds one view or click to the ad's count for `date` (Lagos day). */
  record(adId: string, event: AdEvent, date: LocalDate): Promise<void>;
  /** Day by day, oldest first; days without any are left out. */
  daily(adId: string): Promise<AdDay[]>;
  /** All-time counts per ad id (ads with none are left out). */
  totals(): Promise<Record<string, AdTotals>>;
  /** Counts per ad id from `from` to `to` (inclusive), in one read; ads with none are left out. */
  totalsByAd(from: LocalDate, to: LocalDate): Promise<Map<string, AdTotals>>;
  /** All ads together, day by day from `from` to `to` (inclusive); days without any are left out. */
  dailyTotals(from: LocalDate, to: LocalDate): Promise<AdDay[]>;
}

export interface AdServices {
  ads: AdRepository;
  adStats: AdStats;
  /** Every ad picture, private (pending and rejected ones too). */
  files: FileStorage;
  /**
   * Approved ads' pictures, served straight from a CDN on our own domain so
   * the apps never carry picture traffic. Left out locally: pictures are then
   * served through the apps from `files`.
   */
  publicFiles?: PublicFiles;
}

export interface PublicFiles {
  storage: FileStorage;
  /** e.g. "https://media.bloom.ng"; a file's address is `${baseUrl}/${key}`. */
  baseUrl: string;
  /** Clears addresses from the CDN cache straight away (optional). */
  purge?: (urls: string[]) => Promise<void>;
}

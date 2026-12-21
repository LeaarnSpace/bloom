import type { AgeBand, Frequency, ListingFormat, PriceBasis, Weekday } from "./catalog";
import type { StoredFile } from "./files";
import type { LocalDate } from "./time";

export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface Money {
  amount: number;
  currency: "NGN";
}

export interface ProviderInput {
  name: string;
  description: string;
  city: string;
  phone?: string;
  // IANA zone (e.g. "Africa/Lagos"). Defines the provider's "day" for stats.
  timeZone: string;
  // Profile details collected during onboarding. Optional so a profile can be
  // saved part-way and finished later.
  category?: string;
  area?: string;
  // E.164, like `phone`. Omitted when parents should use the phone number.
  whatsapp?: string;
  publicEmail?: string;
  website?: string;
  yearsExperience?: number;
  experienceSummary?: string;
  qualifications?: Qualification[];
  logo?: StoredFile;
  cac?: CacDetails;
  safetyPolicy?: StoredFile;
}

export interface Qualification {
  id: string;
  title: string;
  file: StoredFile;
}

// Corporate Affairs Commission registration, checked by admins for the
// "Identity verified" badge. Never shown to parents.
export interface CacDetails {
  registrationNumber: string;
  businessType: string;
  certificate?: StoredFile;
}

// New providers wait for admin approval ("pending") before they are public.
// Approval is set in the back office; the provider app shows it as verification status.
export type ProviderStatus = "pending" | "approved" | "rejected";

export interface Provider extends ProviderInput {
  id: string;
  slug: string;
  status: ProviderStatus;
  reviewNote?: string;
  // UTC instants (ISO 8601 with "Z").
  createdAt: string;
  // Set when the provider submits their details for verification (onboarding step 3).
  verificationSubmittedAt?: string;
  // Set when the provider publishes their profile (onboarding step 4).
  publishedAt?: string;
  // Set while the account is deactivated (core accounts.ts). Nothing is deleted.
  deletedAt?: string;
}

// Only "approved" listings are public. Drafts are private to the provider and
// never reach the review queue; submitting a draft and editing a submitted
// listing both send it to "pending".
export type ListingStatus = "draft" | "pending" | "approved" | "rejected";

export interface ListingInput {
  title: string;
  description: string;
  // The first of `categories`: the card's label, picture and share preview.
  category: string;
  // Every category parents find it in (core CATEGORIES names, in that order).
  // Listings saved before there could be several have only `category`; read
  // both through listingCategories.
  categories?: string[];
  city: string;
  price?: Money;
  location: GeoPoint;
  imageUrl?: string;
  // Everything below is collected by the add-listing steps. Optional because
  // drafts are saved step by step; `missingListingSteps` says what is left.
  tags?: string[];
  // The programme's own page; parents fall back to the provider's website.
  websiteUrl?: string;
  // The cover (needed to submit) and up to LISTING_LIMITS.photos more, all
  // 732 × 472 in shape. Cards show the middle of the cover.
  cover?: StoredFile;
  photos?: StoredFile[];
  ageBands?: AgeBand[];
  groupSize?: string;
  format?: ListingFormat;
  // Required for "venue"; the area is used for search and on cards.
  address?: string;
  area?: string;
  season?: string;
  schedule?: ListingSchedule;
  priceBasis?: PriceBasis;
  inclusions?: string[];
  extraCosts?: ExtraCost[];
  // Sent to parents from the enquiry quick actions.
  priceList?: StoredFile;
}

// Times are wall-clock "HH:MM" in the provider's time zone; dates are local.
export type ListingSchedule =
  | {
      kind: "recurring";
      days: Weekday[];
      startTime: string;
      endTime: string;
      frequency: Frequency;
      firstSession: LocalDate;
      lastSession?: LocalDate;
    }
  | { kind: "one_off"; date: LocalDate; startTime: string; durationMinutes: number };

export interface ExtraCost {
  label: string;
  // Zero means "bring your own" or similar, with no charge.
  amount: Money;
}

export interface Listing extends ListingInput {
  id: string;
  providerId: string;
  status: ListingStatus;
  reviewNote?: string;
  // Paused listings stay approved but are hidden from search.
  pausedAt?: string;
  // Parent reviews, aggregated. Absent until the first review.
  rating?: { average: number; count: number };
  // UTC instants (ISO 8601 with "Z").
  createdAt: string;
  updatedAt: string;
}

export interface ReviewDecision {
  status: "approved" | "rejected";
  note?: string;
}

export type ListingSort = "relevance" | "newest" | "price_asc" | "price_desc" | "distance";

export interface ListingQuery {
  text?: string;
  city?: string;
  category?: string;
  priceMin?: number;
  priceMax?: number;
  near?: { point: GeoPoint; radiusKm: number };
  sort?: ListingSort;
  page?: number;
  pageSize?: number;
}

export interface FacetValue {
  value: string;
  count: number;
}

export interface SearchResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  facets: Record<string, FacetValue[]>;
}

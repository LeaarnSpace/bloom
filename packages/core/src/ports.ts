import type { ProviderStatsSummary, TrackedEvent } from "./analytics";
import type { AccountStore } from "./accounts";
import type { Identifier, Session, User } from "./auth";
import type { FileStorage } from "./files";
import type { Locations } from "./locations";
import type { PublicFiles } from "./ads";
import type { EnquiryInbox } from "./messaging";
import type { PlanStore } from "./plans";
import type {
  Listing,
  ListingInput,
  ListingQuery,
  ListingStatus,
  Provider,
  ProviderInput,
  ProviderStatus,
  ReviewDecision,
  SearchResult,
} from "./domain";
import type { LocalDateRange } from "./time";
import type { PlatformStats } from "./platform-stats";
import type { ReviewLog } from "./review-log";
import type { WaitlistSignup } from "./waitlist";

// Ports: every external service the app depends on is described here and
// implemented by an adapter package. Apps wire adapters in their services file,
// so swapping a vendor (search engine, database, map/geocoding provider, chat
// backend...) never touches pages or designs.

// Returns listings in any status; callers decide what is public.
export interface ListingRepository {
  getById(id: string): Promise<Listing | null>;
  listByProvider(providerId: string): Promise<Listing[]>;
  // Leaves out listings of deactivated providers (back-office lists).
  listByStatus(status: ListingStatus): Promise<Listing[]>;
  create(providerId: string, input: ListingInput): Promise<Listing>;
  // Edits send the listing back to "pending" for review; a draft stays a draft.
  update(id: string, input: ListingInput): Promise<Listing | null>;
  review(id: string, decision: ReviewDecision): Promise<Listing | null>;
  // Provider-side lifecycle: drafts are saved step by step, then submitted.
  createDraft(providerId: string, input: ListingInput): Promise<Listing>;
  submit(id: string): Promise<Listing | null>;
  setPaused(id: string, paused: boolean): Promise<Listing | null>;
  remove(id: string): Promise<void>;
}

// Only ever returns approved listings, never from a provider hidden from the
// site (isHiddenFromSite).
export interface ListingSearch {
  search(query: ListingQuery): Promise<SearchResult<Listing>>;
}

// getById and getBySlug return any provider, deactivated too; the public site
// reads with the getPublic* ones.
export interface ProviderRepository {
  getById(id: string): Promise<Provider | null>;
  getBySlug(slug: string): Promise<Provider | null>;
  // Null when the provider is hidden from the site (isHiddenFromSite), whatever its status.
  getPublicById(id: string): Promise<Provider | null>;
  getPublicBySlug(slug: string): Promise<Provider | null>;
  // Leaves out deactivated providers.
  listByStatus(status: ProviderStatus): Promise<Provider[]>;
  // Deactivated providers, newest first.
  listDeactivated(): Promise<Provider[]>;
  // New providers start "pending".
  create(input: ProviderInput): Promise<Provider>;
  review(id: string, decision: ReviewDecision): Promise<Provider | null>;
  // Provider-side onboarding and account housekeeping.
  update(id: string, changes: Partial<ProviderInput>): Promise<Provider | null>;
  // Sends the profile (back) to "pending" so admins check the new details.
  submitForVerification(id: string): Promise<Provider | null>;
  publish(id: string): Promise<Provider | null>;
  // Deactivates (a UTC instant) or brings back (null). Accounts are never deleted.
  setDeleted(id: string, deletedAt: string | null): Promise<void>;
  // Removes contact details, documents, name and slug (account-rules anonymisedProvider).
  anonymise(id: string): Promise<void>;
}

// Delivers one-time codes. Separate from auth so how codes travel can change
// without touching sign-in; today it's an email built from a template and sent
// through a Mailer (see email.ts).
export interface CodeSender {
  send(to: Identifier, code: string): Promise<void>;
}

export type RequestCodeResult = { ok: true } | { ok: false; reason: "rate_limited" };

// "closed": the code was right, but the account can't sign in (canSignIn).
export type VerifyCodeResult = { ok: true; session: Session } | { ok: false; reason: "invalid_code" | "closed" };

export type ChangeIdentifierResult = { ok: true } | { ok: false; reason: "invalid_code" | "taken" };

// Passwordless sign-in with a one-time code sent by email or SMS.
// First successful sign-in with a new identifier creates the user. Accounts
// that can't sign in (account-rules canSignIn) get "closed", and getUser
// returns null for them.
export interface AuthService {
  requestCode(to: Identifier): Promise<RequestCodeResult>;
  verifyCode(to: Identifier, code: string): Promise<VerifyCodeResult>;
  getUser(sessionToken: string): Promise<User | null>;
  signOut(sessionToken: string): Promise<void>;
  linkProvider(userId: string, providerId: string): Promise<void>;
  // Moves the user to a new email or phone after a code sent to it (requestCode)
  // is confirmed. Never signs anyone in.
  changeIdentifier(userId: string, to: Identifier, code: string): Promise<ChangeIdentifierResult>;
}

// Write side of analytics. A production setup might fan out to our own event
// store (for provider stats) and a product-analytics tool (for our own funnels).
export interface AnalyticsSink {
  record(events: TrackedEvent[]): Promise<void>;
}

// Read side: the numbers we show providers. Must come from data we own.
// Days are bucketed in range.timeZone, never the server's zone.
export interface ProviderStats {
  summary(providerId: string, range: LocalDateRange): Promise<ProviderStatsSummary>;
}

// Adding an email that is already on the list is not an error and must not be
// distinguishable from a new sign-up (never reveal who is on the list).
export interface WaitlistRepository {
  add(signup: WaitlistSignup): Promise<void>;
}

export interface Services {
  auth: AuthService;
  listings: ListingRepository;
  listingSearch: ListingSearch;
  providers: ProviderRepository;
  analytics: AnalyticsSink;
  providerStats: ProviderStats;
  waitlist: WaitlistRepository;
  // Provider app: uploaded documents and parent enquiries.
  files: FileStorage;
  // The public bucket for approved pictures (logos, covers); unset without R2.
  publicFiles?: PublicFiles;
  enquiries: EnquiryInbox;
  // Back office: platform-wide numbers and the audit trail of review decisions.
  platformStats: PlatformStats;
  reviewLog: ReviewLog;
  // Plans, their features and each provider's plan (core plans.ts).
  plans: PlanStore;
  // Deactivation, risk status and retention of sign-in accounts (core accounts.ts).
  accounts: AccountStore;
  // States and their areas, for events, providers and listings (core locations.ts).
  locations: Locations;
}

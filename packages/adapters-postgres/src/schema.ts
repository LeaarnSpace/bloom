import type { EventImageCrop, EventPriceTier } from "@bloom/core";
import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  date,
  index,
  doublePrecision,
  integer,
  jsonb,
  pgSchema,
  primaryKey,
  smallint,
  text,
  time,
  timestamp,
  unique,
} from "drizzle-orm/pg-core";

// Database schema. Source of truth for migrations: change it here, then run
// `pnpm db:generate` to write the SQL migration and `pnpm db:migrate` to apply it.

// All of Bloom's tables live in the "main" Postgres schema.
export const main = pgSchema("main");

// Email sign-ups, one row per email and list (the first sign-up is kept).
// list: "loop" ("Stay in the loop") or "roundup" (the weekly What's on
// round-up). Emails are personal data (NDPA 2023).
export const waitlist = main.table(
  "waitlist",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    // Lower-cased and trimmed by the app (normalizeEmail); the check enforces it.
    email: text("email").notNull(),
    list: text("list").notNull().default("loop"),
    // Which design the visitor saw when signing up ("warm", "clean", ...).
    designId: text("design_id").notNull(),
    // A UTC instant; timestamptz always stores UTC.
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique("waitlist_email_list_key").on(t.email, t.list),
    check("waitlist_email_check", sql`${t.email} = lower(btrim(${t.email})) and length(${t.email}) between 3 and 254`),
    check("waitlist_list_check", sql`${t.list} in ('loop', 'roundup')`),
  ],
);

// "What's on" events (bloom.ng/events). One row per event; a weekly event is
// one row, and the days it happens on are worked out when searching (see
// events.ts), so nothing has to run on a schedule to keep dates topped up.
//
// When it happens is kept as a local date and times plus the zone, because it
// is a wall-clock fact about the venue. The *_at columns are UTC instants.
export const events = main.table(
  "events",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    slug: text("slug").notNull().unique("events_slug_key"),
    title: text("title").notNull(),
    organiserName: text("organiser_name").notNull(),
    // "weekly" | "open_day" | "family" | "one_off"
    type: text("type").notNull(),
    // One of core's EVENT_GENRES / CATEGORIES; validated by the app, which owns the lists.
    genre: text("genre"),
    category: text("category"),
    summary: text("summary").notNull(),
    description: text("description"),

    startDate: date("start_date").notNull(),
    startTime: time("start_time").notNull(),
    endTime: time("end_time").notNull(),
    timeZone: text("time_zone").notNull().default("Africa/Lagos"),
    // "none" | "weekly"
    repeats: text("repeats").notNull().default("none"),
    repeatUntil: date("repeat_until"),
    // A daily event's days of the week (1 = Monday … 7 = Sunday); null = every day.
    days: smallint("days").array(),

    online: boolean("online").notNull().default(false),
    venueName: text("venue_name"),
    venueAddress: text("venue_address"),
    state: text("state"),
    area: text("area"),

    ageMin: integer("age_min").notNull(),
    ageMax: integer("age_max").notNull(),
    // Whole naira per child; 0 is free. With tiers, the cheapest tier's.
    price: integer("price").notNull(),
    originalPrice: integer("original_price"),
    // Two or more named prices (Regular, VIP, Family…); null for one price.
    // Checked in core (eventInputErrors); the search reads each tier's price.
    priceTiers: jsonb("price_tiers").$type<EventPriceTier[]>(),
    // "free" | "spotlight"
    tier: text("tier").notNull().default("free"),
    slotsLeft: integer("slots_left"),
    language: text("language"),
    attendanceNote: text("attendance_note"),
    whatToBring: text("what_to_bring")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    safetyPoints: text("safety_points")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    arrivalNotes: text("arrival_notes"),
    notes: text("notes"),
    websiteUrl: text("website_url"),
    imageUrl: text("image_url"),
    pageImageUrl: text("page_image_url"),
    // The areas the cards and the event page show (EventImageCrop).
    imageCardCrop: jsonb("image_card_crop").$type<EventImageCrop>(),
    imagePageCrop: jsonb("image_page_crop").$type<EventImageCrop>(),

    // "pending" | "approved" | "rejected" | "removed". Only "approved" is public.
    status: text("status").notNull().default("pending"),
    reviewNote: text("review_note"),
    // "organiser" | "backoffice" | "import" | "scrape"
    source: text("source").notNull(),
    // The page an imported or scraped event came from; also used to spot repeats.
    sourceUrl: text("source_url"),
    // Personal data (NDPA 2023): only for telling the organiser the decision.
    submitterEmail: text("submitter_email"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
  },
  (t) => [
    check("events_type_check", sql`${t.type} in ('weekly', 'open_day', 'family', 'one_off')`),
    check("events_repeats_check", sql`${t.repeats} in ('none', 'weekly', 'daily')`),
    check("events_daily_end_check", sql`${t.repeats} <> 'daily' or ${t.repeatUntil} is not null`),
    check("events_tier_check", sql`${t.tier} in ('free', 'spotlight')`),
    check("events_status_check", sql`${t.status} in ('pending', 'approved', 'rejected', 'removed')`),
    check("events_source_check", sql`${t.source} in ('organiser', 'backoffice', 'import', 'scrape')`),
    check("events_age_check", sql`${t.ageMin} between 0 and 18 and ${t.ageMax} between ${t.ageMin} and 18`),
    check(
      "events_price_check",
      sql`${t.price} >= 0 and (${t.originalPrice} is null or ${t.originalPrice} > ${t.price})`,
    ),
    check("events_time_check", sql`${t.endTime} > ${t.startTime}`),
    check("events_repeat_until_check", sql`${t.repeatUntil} is null or ${t.repeatUntil} >= ${t.startDate}`),
    check("events_place_check", sql`${t.online} or ${t.state} is not null`),
    // Public pages read approved events by date; the back office reads queues by status.
    index("events_status_start_date_idx").on(t.status, t.startDate),
    index("events_state_area_idx").on(t.state, t.area),
  ],
);

// "Report a concern" about an event. Read by the back office.
export const eventReports = main.table(
  "event_reports",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    eventId: bigint("event_id", { mode: "number" })
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    // "safety" | "wrong_details" | "not_happening" | "other"
    concern: text("concern").notNull(),
    details: text("details").notNull(),
    // Personal data (NDPA 2023); optional.
    email: text("email"),
    mayContact: boolean("may_contact").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  },
  (t) => [
    check("event_reports_concern_check", sql`${t.concern} in ('safety', 'wrong_details', 'not_happening', 'other')`),
    index("event_reports_event_id_idx").on(t.eventId),
  ],
);

// Old Friday round-up sign-ups (email or WhatsApp number). No longer written:
// round-up emails are now on the waitlist table (list "roundup", copied over
// by migration 0004) and WhatsApp is a channel people join themselves. Kept
// until the old rows (personal data, NDPA 2023) are deleted on purpose.
export const roundupSubscriptions = main.table(
  "roundup_subscriptions",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    // "email" | "whatsapp"
    channel: text("channel").notNull(),
    // A lower-cased email, or a phone number in E.164.
    contact: text("contact").notNull(),
    ageBand: text("age_band"),
    state: text("state"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    unsubscribedAt: timestamp("unsubscribed_at", { withTimezone: true }),
  },
  (t) => [
    unique("roundup_subscriptions_channel_contact_key").on(t.channel, t.contact),
    check("roundup_subscriptions_channel_check", sql`${t.channel} in ('email', 'whatsapp')`),
  ],
);

// Sponsored ads (back office "Ads"). Shown only when approved and today
// (Lagos) is within starts_on..ends_on.
export const ads = main.table(
  "ads",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    name: text("name").notNull(),
    advertiser: text("advertiser").notNull(),
    // "events_listing"
    slot: text("slot").notNull(),
    // The picture's key in file storage (Cloudflare R2), e.g. "ads/<uuid>".
    imageKey: text("image_key").notNull(),
    altText: text("alt_text").notNull(),
    linkUrl: text("link_url").notNull(),
    startsOn: date("starts_on").notNull(),
    endsOn: date("ends_on").notNull(),
    // Personal data (NDPA 2023); never shown publicly.
    contactEmail: text("contact_email"),
    notes: text("notes"),
    // "pending" | "approved" | "rejected" | "paused"
    status: text("status").notNull().default("pending"),
    reviewNote: text("review_note"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
  },
  (t) => [
    check("ads_status_check", sql`${t.status} in ('pending', 'approved', 'rejected', 'paused')`),
    check("ads_dates_check", sql`${t.endsOn} >= ${t.startsOn}`),
    check("ads_link_url_check", sql`${t.linkUrl} like 'https://%'`),
    // The public pages look up live ads by slot and date.
    index("ads_slot_status_dates_idx").on(t.slot, t.status, t.startsOn, t.endsOn),
  ],
);

// Views and clicks per ad per Lagos day: one row a day, counters bumped in place.
export const adDailyStats = main.table(
  "ad_daily_stats",
  {
    adId: bigint("ad_id", { mode: "number" })
      .notNull()
      .references(() => ads.id, { onDelete: "cascade" }),
    day: date("day").notNull(),
    impressions: integer("impressions").notNull().default(0),
    clicks: integer("clicks").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.adId, t.day], name: "ad_daily_stats_pkey" })],
);

// ---------------------------------------------------------------------------
// Providers, listings, provider sign-in, enquiries and stats: shared by the
// web, provider and back-office apps. Columns hold what is queried, filtered
// or constrained; the rest of each record (profile details, schedules,
// uploaded-file references) is kept whole in `data` as the app's own type,
// so adding a profile field never needs a migration.

export const providers = main.table(
  "providers",
  {
    id: text("id").primaryKey(),
    // Kept on rename so links parents already have keep working.
    slug: text("slug").notNull().unique("providers_slug_key"),
    name: text("name").notNull(),
    // "pending" | "approved" | "rejected"
    status: text("status").notNull().default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    // Set while the account is deactivated (core accounts.ts): off the site and
    // the back office's lists, nothing deleted.
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    // Everything else on Provider (core domain.ts). Personal data (NDPA 2023):
    // phone, emails, CAC details.
    data: jsonb("data").notNull(),
  },
  (t) => [
    check("providers_status_check", sql`${t.status} in ('pending', 'approved', 'rejected')`),
    index("providers_status_idx").on(t.status),
  ],
);

export const listings = main.table(
  "listings",
  {
    id: text("id").primaryKey(),
    providerId: text("provider_id")
      .notNull()
      .references(() => providers.id, { onDelete: "cascade" }),
    // "draft" | "pending" | "approved" | "rejected"
    status: text("status").notNull(),
    pausedAt: timestamp("paused_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    // Searched and sorted on; also inside `data`, which is the record itself.
    title: text("title").notNull(),
    category: text("category").notNull(),
    city: text("city").notNull(),
    priceAmount: integer("price_amount"),
    lat: doublePrecision("lat").notNull(),
    lng: doublePrecision("lng").notNull(),
    data: jsonb("data").notNull(),
  },
  (t) => [
    check("listings_status_check", sql`${t.status} in ('draft', 'pending', 'approved', 'rejected')`),
    index("listings_provider_id_idx").on(t.providerId),
    index("listings_status_updated_at_idx").on(t.status, t.updatedAt),
  ],
);

// Provider-app accounts (passwordless: a one-time code by email or SMS).
// Personal data (NDPA 2023).
export const users = main.table(
  "users",
  {
    id: text("id").primaryKey(),
    email: text("email").unique("users_email_key"),
    // E.164.
    phone: text("phone").unique("users_phone_key"),
    // "provider" | "admin"
    role: text("role").notNull().default("provider"),
    providerId: text("provider_id").references(() => providers.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    // Core account-rules RISK_STATUSES. Applies to active and deactivated accounts.
    riskStatus: text("risk_status").notNull().default("CLEAR"),
    // Deactivation (core accounts.ts). Accounts are never deleted.
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    // "self", or the email of the member of staff.
    deletedBy: text("deleted_by"),
    deletionReason: text("deletion_reason"),
    // The email before it was freed ("a@b.com#deleted-…"), for reactivating.
    originalEmail: text("original_email"),
    // When personal details were removed after the retention period.
    anonymisedAt: timestamp("anonymised_at", { withTimezone: true }),
  },
  (t) => [
    check("users_role_check", sql`${t.role} in ('provider', 'admin')`),
    check("users_identifier_check", sql`${t.email} is not null or ${t.phone} is not null`),
    check(
      "users_risk_status_check",
      sql`${t.riskStatus} in ('CLEAR', 'UNDER_REVIEW', 'RESTRICTED', 'SUSPECTED_FRAUD', 'CONFIRMED_FRAUD')`,
    ),
    index("users_provider_id_idx").on(t.providerId),
    index("users_deleted_at_idx").on(t.deletedAt),
  ],
);

// Every risk status change, deactivation and reactivation of an account.
// Kept when personal details are removed.
export const userRiskLog = main.table(
  "user_risk_log",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    fromStatus: text("from_status").notNull(),
    toStatus: text("to_status").notNull(),
    note: text("note"),
    // "self", "retention", or a staff email.
    changedBy: text("changed_by").notNull(),
    changedAt: timestamp("changed_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("user_risk_log_user_id_idx").on(t.userId, t.changedAt)],
);

// Signed-in sessions. Only a hash of the token is stored, so a copy of the
// table can't be used to sign in.
export const sessions = main.table(
  "sessions",
  {
    tokenHash: text("token_hash").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (t) => [index("sessions_user_id_idx").on(t.userId)],
);

// The latest one-time code per email or phone ("email:a@b.c"), hashed.
export const loginCodes = main.table("login_codes", {
  identifier: text("identifier").primaryKey(),
  codeHash: text("code_hash").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  sentAt: timestamp("sent_at", { withTimezone: true }).notNull(),
  // Wrong guesses at this code.
  attempts: integer("attempts").notNull().default(0),
  // Kept across new codes (core auth.ts limits): wrong guesses since
  // failed_since, and the lock they lead to.
  failedAttempts: integer("failed_attempts").notNull().default(0),
  failedSince: timestamp("failed_since", { withTimezone: true }),
  lockedUntil: timestamp("locked_until", { withTimezone: true }),
  // Codes sent since day_started (a rolling 24 hours).
  dayCount: integer("day_count").notNull().default(0),
  dayStarted: timestamp("day_started", { withTimezone: true }).notNull().defaultNow(),
});

// Parent conversations with a provider. Messages, the parent's details and
// trial details are kept whole in `data`. Personal data (NDPA 2023).
export const enquiries = main.table(
  "enquiries",
  {
    id: text("id").primaryKey(),
    providerId: text("provider_id")
      .notNull()
      .references(() => providers.id, { onDelete: "cascade" }),
    // Not a foreign key: the conversation stays when a listing is deleted.
    listingId: text("listing_id").notNull(),
    status: text("status").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    data: jsonb("data").notNull(),
  },
  (t) => [index("enquiries_provider_id_updated_at_idx").on(t.providerId, t.updatedAt)],
);

// Interest without a conversation ("Book a trial", "Join waitlist").
export const leads = main.table(
  "leads",
  {
    id: text("id").primaryKey(),
    providerId: text("provider_id")
      .notNull()
      .references(() => providers.id, { onDelete: "cascade" }),
    listingId: text("listing_id").notNull(),
    at: timestamp("at", { withTimezone: true }).notNull(),
    data: jsonb("data").notNull(),
  },
  (t) => [index("leads_provider_id_at_idx").on(t.providerId, t.at)],
);

// Page views and taps on the public site (core analytics EVENT_NAMES), for
// provider and platform stats. No personal data: the visitor id is a random
// cookie value.
export const trackedEvents = main.table(
  "tracked_events",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    name: text("name").notNull(),
    providerId: text("provider_id").notNull(),
    listingId: text("listing_id"),
    visitorId: text("visitor_id").notNull(),
    at: timestamp("at", { withTimezone: true }).notNull(),
  },
  (t) => [index("tracked_events_provider_id_at_idx").on(t.providerId, t.at), index("tracked_events_at_idx").on(t.at)],
);

// Who approved, rejected, removed, paused or resumed what (back office).
export const reviewLog = main.table(
  "review_log",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    // "provider" | "listing" | "event" | "ad"
    subject: text("subject").notNull(),
    subjectId: text("subject_id").notNull(),
    status: text("status").notNull(),
    note: text("note"),
    reviewerId: text("reviewer_id").notNull(),
    reviewerLabel: text("reviewer_label").notNull(),
    at: timestamp("at", { withTimezone: true }).notNull(),
  },
  (t) => [index("review_log_subject_idx").on(t.subject, t.subjectId, t.at)],
);

// Back-office staff: everyone who has signed in with a company Google account,
// and the role a Super Admin gave them. No role (null): signed in, no access
// yet. Super Admins named in SUPER_ADMIN_EMAILS have the role whatever this
// says (the app decides; see effectiveRole in @bloom/core).
export const staffMembers = main.table(
  "staff_members",
  {
    // Lower-cased by the app; the check enforces it.
    email: text("email").primaryKey(),
    name: text("name").notNull().default(""),
    role: text("role"),
    firstSeenAt: timestamp("first_seen_at", { withTimezone: true }).notNull().defaultNow(),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
    // The email of the Super Admin who last changed the role, and when.
    roleSetBy: text("role_set_by"),
    roleSetAt: timestamp("role_set_at", { withTimezone: true }),
  },
  (t) => [
    check("staff_members_email_lower", sql`${t.email} = lower(${t.email})`),
    check("staff_members_role_known", sql`${t.role} is null or ${t.role} in ('super_admin', 'admin')`),
  ],
);

// The areas staff pick from, one row per state (see Locations in @bloom/core).
// Only steers the back office's choices: each event keeps its own area text.
// Kept A–Z and free of repeats (ignoring capitals) by the app.
export const locations = main.table("locations", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
  state: text("state").notNull().unique(),
  areas: text("areas")
    .array()
    .notNull()
    .default(sql`'{}'::text[]`),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// Provider plans (Free, Pro) and what each includes; see plans.ts in
// @bloom/core. Staff edit them in the back office; every app reads them here.
export const plans = main.table(
  "plans",
  {
    key: text("key").primaryKey(),
    name: text("name").notNull(),
    // Whole naira; null is free.
    priceMonthly: integer("price_monthly"),
    priceYearly: integer("price_yearly"),
    // Whether the plan has a free trial at all, and its usual length.
    trialsOffered: boolean("trials_offered").notNull().default(false),
    trialDays: integer("trial_days").notNull().default(0),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("plans_key_known", sql`${t.key} in ('free', 'pro')`),
    check("plans_trial_days_range", sql`${t.trialDays} between 0 and 365`),
  ],
);

// The features a plan can include. Keys are fixed by the app (FEATURES in
// @bloom/core), which checks them; names and descriptions are edited here.
export const features = main.table("features", {
  key: text("key").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
});

// Which plan includes which feature.
export const planFeatures = main.table(
  "plan_features",
  {
    planKey: text("plan_key")
      .notNull()
      .references(() => plans.key, { onDelete: "cascade" }),
    featureKey: text("feature_key")
      .notNull()
      .references(() => features.key, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.planKey, t.featureKey] })],
);

// The plan staff put each provider on. No row: Free. A trial counts until
// trial_ends_at, then the provider is back on Free.
export const providerSubscriptions = main.table(
  "provider_subscriptions",
  {
    providerId: text("provider_id")
      .primaryKey()
      .references(() => providers.id, { onDelete: "cascade" }),
    planKey: text("plan_key")
      .notNull()
      .references(() => plans.key),
    // "active" | "trialing"
    status: text("status").notNull(),
    trialEndsAt: timestamp("trial_ends_at", { withTimezone: true }),
    // The staff email that set it, and when.
    setBy: text("set_by").notNull(),
    setAt: timestamp("set_at", { withTimezone: true }).notNull().defaultNow(),
    note: text("note"),
  },
  (t) => [
    check("provider_subscriptions_status_known", sql`${t.status} in ('active', 'trialing')`),
    check("provider_subscriptions_trial_has_end", sql`${t.status} <> 'trialing' or ${t.trialEndsAt} is not null`),
  ],
);

// Platform-wide switches set in the back office, one row each, read by every
// app. "preview_all_pro" (boolean): every provider gets Pro during the preview.
// "deleted_account_retention_days" (number): how long a deactivated CLEAR
// account keeps its personal details (core account-rules).
export const appSettings = main.table("app_settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  updatedBy: text("updated_by"),
});

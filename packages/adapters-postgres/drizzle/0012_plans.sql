CREATE TABLE "main"."app_settings" (
	"key" text PRIMARY KEY NOT NULL,
	"value" jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" text
);
--> statement-breakpoint
CREATE TABLE "main"."features" (
	"key" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"description" text DEFAULT '' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "main"."plan_features" (
	"plan_key" text NOT NULL,
	"feature_key" text NOT NULL,
	CONSTRAINT "plan_features_plan_key_feature_key_pk" PRIMARY KEY("plan_key","feature_key")
);
--> statement-breakpoint
CREATE TABLE "main"."plans" (
	"key" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"price_monthly" integer,
	"price_yearly" integer,
	"trials_offered" boolean DEFAULT false NOT NULL,
	"trial_days" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "plans_key_known" CHECK ("main"."plans"."key" in ('free', 'pro')),
	CONSTRAINT "plans_trial_days_range" CHECK ("main"."plans"."trial_days" between 0 and 365)
);
--> statement-breakpoint
CREATE TABLE "main"."provider_subscriptions" (
	"provider_id" text PRIMARY KEY NOT NULL,
	"plan_key" text NOT NULL,
	"status" text NOT NULL,
	"trial_ends_at" timestamp with time zone,
	"set_by" text NOT NULL,
	"set_at" timestamp with time zone DEFAULT now() NOT NULL,
	"note" text,
	CONSTRAINT "provider_subscriptions_status_known" CHECK ("main"."provider_subscriptions"."status" in ('active', 'trialing')),
	CONSTRAINT "provider_subscriptions_trial_has_end" CHECK ("main"."provider_subscriptions"."status" <> 'trialing' or "main"."provider_subscriptions"."trial_ends_at" is not null)
);
--> statement-breakpoint
ALTER TABLE "main"."plan_features" ADD CONSTRAINT "plan_features_plan_key_plans_key_fk" FOREIGN KEY ("plan_key") REFERENCES "main"."plans"("key") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "main"."plan_features" ADD CONSTRAINT "plan_features_feature_key_features_key_fk" FOREIGN KEY ("feature_key") REFERENCES "main"."features"("key") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "main"."provider_subscriptions" ADD CONSTRAINT "provider_subscriptions_provider_id_providers_id_fk" FOREIGN KEY ("provider_id") REFERENCES "main"."providers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "main"."provider_subscriptions" ADD CONSTRAINT "provider_subscriptions_plan_key_plans_key_fk" FOREIGN KEY ("plan_key") REFERENCES "main"."plans"("key") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
-- The catalog Bloom starts with (DEFAULT_CATALOG in @bloom/core plans.ts).
INSERT INTO "main"."plans" ("key", "name", "price_monthly", "price_yearly", "trials_offered", "trial_days") VALUES
  ('free', 'Free', NULL, NULL, false, 0),
  ('pro', 'Pro', 7500, 75000, false, 7)
ON CONFLICT ("key") DO NOTHING;
--> statement-breakpoint
INSERT INTO "main"."features" ("key", "name", "description") VALUES
  ('public_profile', 'Public profile and listings', ''),
  ('verification_badges', 'Verification badges (Listed to Bloom Trusted)', ''),
  ('enquiries_chat', 'Parent enquiries and chat', ''),
  ('interest_count', 'A count of parents who showed interest', ''),
  ('reviews', 'Reviews from parents who attended', ''),
  ('insights', 'Insights: profile views, saves, enquiries, trials and enrolments', 'The dashboard''s numbers and charts.'),
  ('parent_interest', 'Parent interest and waitlist', ''),
  ('unmet_demand', 'Unmet demand in your area', ''),
  ('benchmarking', 'Benchmarking against similar providers', ''),
  ('rich_profile', 'Rich profile: photo and video gallery, fee breakdown, programme outline and an optional banner', ''),
  ('trials_open_days', 'Trial and open-day booking', ''),
  ('whatsapp_handoff', 'WhatsApp handoff with context attached', ''),
  ('lead_inbox', 'Lead inbox with the details parents agree to share', '')
ON CONFLICT ("key") DO NOTHING;
--> statement-breakpoint
INSERT INTO "main"."plan_features" ("plan_key", "feature_key") VALUES
  ('free', 'public_profile'),
  ('free', 'verification_badges'),
  ('free', 'enquiries_chat'),
  ('free', 'interest_count'),
  ('free', 'reviews'),
  ('pro', 'public_profile'),
  ('pro', 'verification_badges'),
  ('pro', 'enquiries_chat'),
  ('pro', 'interest_count'),
  ('pro', 'reviews'),
  ('pro', 'insights'),
  ('pro', 'parent_interest'),
  ('pro', 'unmet_demand'),
  ('pro', 'benchmarking'),
  ('pro', 'rich_profile'),
  ('pro', 'trials_open_days'),
  ('pro', 'whatsapp_handoff'),
  ('pro', 'lead_inbox')
ON CONFLICT DO NOTHING;
--> statement-breakpoint
-- The preview switch starts on: every provider has been seeing Pro. Trials start off (undecided).
INSERT INTO "main"."app_settings" ("key", "value") VALUES ('preview_all_pro', 'true'::jsonb) ON CONFLICT ("key") DO NOTHING;
--> statement-breakpoint
-- Providers already marked Pro keep it, now in provider_subscriptions; the old copy leaves their data.
INSERT INTO "main"."provider_subscriptions" ("provider_id", "plan_key", "status", "set_by")
  SELECT "id", 'pro', 'active', 'migration' FROM "main"."providers" WHERE "data"->>'plan' = 'pro'
ON CONFLICT ("provider_id") DO NOTHING;
--> statement-breakpoint
UPDATE "main"."providers" SET "data" = "data" - 'plan' WHERE "data" ? 'plan';

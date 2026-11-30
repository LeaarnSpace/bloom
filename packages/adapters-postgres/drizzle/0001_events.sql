CREATE TABLE "main"."event_reports" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "main"."event_reports_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"event_id" bigint NOT NULL,
	"concern" text NOT NULL,
	"details" text NOT NULL,
	"email" text,
	"may_contact" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"resolved_at" timestamp with time zone,
	CONSTRAINT "event_reports_concern_check" CHECK ("main"."event_reports"."concern" in ('safety', 'wrong_details', 'not_happening', 'other'))
);
--> statement-breakpoint
CREATE TABLE "main"."events" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "main"."events_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"organiser_name" text NOT NULL,
	"type" text NOT NULL,
	"genre" text,
	"category" text,
	"summary" text NOT NULL,
	"description" text,
	"start_date" date NOT NULL,
	"start_time" time NOT NULL,
	"end_time" time NOT NULL,
	"time_zone" text DEFAULT 'Africa/Lagos' NOT NULL,
	"repeats" text DEFAULT 'none' NOT NULL,
	"repeat_until" date,
	"online" boolean DEFAULT false NOT NULL,
	"venue_name" text,
	"venue_address" text,
	"state" text,
	"area" text,
	"age_min" integer NOT NULL,
	"age_max" integer NOT NULL,
	"price" integer NOT NULL,
	"original_price" integer,
	"tier" text DEFAULT 'free' NOT NULL,
	"slots_left" integer,
	"language" text,
	"attendance_note" text,
	"what_to_bring" text[] DEFAULT '{}'::text[] NOT NULL,
	"safety_points" text[] DEFAULT '{}'::text[] NOT NULL,
	"arrival_notes" text,
	"notes" text,
	"website_url" text,
	"image_url" text,
	"status" text DEFAULT 'pending' NOT NULL,
	"review_note" text,
	"source" text NOT NULL,
	"source_url" text,
	"submitter_email" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"reviewed_at" timestamp with time zone,
	CONSTRAINT "events_slug_key" UNIQUE("slug"),
	CONSTRAINT "events_type_check" CHECK ("main"."events"."type" in ('weekly', 'open_day', 'family', 'one_off')),
	CONSTRAINT "events_repeats_check" CHECK ("main"."events"."repeats" in ('none', 'weekly')),
	CONSTRAINT "events_tier_check" CHECK ("main"."events"."tier" in ('free', 'spotlight')),
	CONSTRAINT "events_status_check" CHECK ("main"."events"."status" in ('pending', 'approved', 'rejected', 'removed')),
	CONSTRAINT "events_source_check" CHECK ("main"."events"."source" in ('organiser', 'backoffice', 'import', 'scrape')),
	CONSTRAINT "events_age_check" CHECK ("main"."events"."age_min" between 0 and 18 and "main"."events"."age_max" between "main"."events"."age_min" and 18),
	CONSTRAINT "events_price_check" CHECK ("main"."events"."price" >= 0 and ("main"."events"."original_price" is null or "main"."events"."original_price" > "main"."events"."price")),
	CONSTRAINT "events_time_check" CHECK ("main"."events"."end_time" > "main"."events"."start_time"),
	CONSTRAINT "events_repeat_until_check" CHECK ("main"."events"."repeat_until" is null or "main"."events"."repeat_until" >= "main"."events"."start_date"),
	CONSTRAINT "events_place_check" CHECK ("main"."events"."online" or "main"."events"."state" is not null)
);
--> statement-breakpoint
CREATE TABLE "main"."roundup_subscriptions" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "main"."roundup_subscriptions_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"channel" text NOT NULL,
	"contact" text NOT NULL,
	"age_band" text,
	"state" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"unsubscribed_at" timestamp with time zone,
	CONSTRAINT "roundup_subscriptions_channel_contact_key" UNIQUE("channel","contact"),
	CONSTRAINT "roundup_subscriptions_channel_check" CHECK ("main"."roundup_subscriptions"."channel" in ('email', 'whatsapp'))
);
--> statement-breakpoint
ALTER TABLE "main"."event_reports" ADD CONSTRAINT "event_reports_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "main"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "event_reports_event_id_idx" ON "main"."event_reports" USING btree ("event_id");--> statement-breakpoint
CREATE INDEX "events_status_start_date_idx" ON "main"."events" USING btree ("status","start_date");--> statement-breakpoint
CREATE INDEX "events_state_area_idx" ON "main"."events" USING btree ("state","area");
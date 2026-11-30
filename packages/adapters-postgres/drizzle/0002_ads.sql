CREATE TABLE "main"."ad_daily_stats" (
	"ad_id" bigint NOT NULL,
	"day" date NOT NULL,
	"impressions" integer DEFAULT 0 NOT NULL,
	"clicks" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "ad_daily_stats_pkey" PRIMARY KEY("ad_id","day")
);
--> statement-breakpoint
CREATE TABLE "main"."ads" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "main"."ads_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"name" text NOT NULL,
	"advertiser" text NOT NULL,
	"slot" text NOT NULL,
	"image_key" text NOT NULL,
	"alt_text" text NOT NULL,
	"link_url" text NOT NULL,
	"starts_on" date NOT NULL,
	"ends_on" date NOT NULL,
	"contact_email" text,
	"notes" text,
	"status" text DEFAULT 'pending' NOT NULL,
	"review_note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"reviewed_at" timestamp with time zone,
	CONSTRAINT "ads_status_check" CHECK ("main"."ads"."status" in ('pending', 'approved', 'rejected', 'paused')),
	CONSTRAINT "ads_dates_check" CHECK ("main"."ads"."ends_on" >= "main"."ads"."starts_on"),
	CONSTRAINT "ads_link_url_check" CHECK ("main"."ads"."link_url" like 'https://%')
);
--> statement-breakpoint
ALTER TABLE "main"."ad_daily_stats" ADD CONSTRAINT "ad_daily_stats_ad_id_ads_id_fk" FOREIGN KEY ("ad_id") REFERENCES "main"."ads"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ads_slot_status_dates_idx" ON "main"."ads" USING btree ("slot","status","starts_on","ends_on");
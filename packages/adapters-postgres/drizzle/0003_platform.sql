CREATE TABLE "main"."enquiries" (
	"id" text PRIMARY KEY NOT NULL,
	"provider_id" text NOT NULL,
	"listing_id" text NOT NULL,
	"status" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"data" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "main"."leads" (
	"id" text PRIMARY KEY NOT NULL,
	"provider_id" text NOT NULL,
	"listing_id" text NOT NULL,
	"at" timestamp with time zone NOT NULL,
	"data" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "main"."listings" (
	"id" text PRIMARY KEY NOT NULL,
	"provider_id" text NOT NULL,
	"status" text NOT NULL,
	"paused_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"title" text NOT NULL,
	"category" text NOT NULL,
	"city" text NOT NULL,
	"price_amount" integer,
	"lat" double precision NOT NULL,
	"lng" double precision NOT NULL,
	"data" jsonb NOT NULL,
	CONSTRAINT "listings_status_check" CHECK ("main"."listings"."status" in ('draft', 'pending', 'approved', 'rejected'))
);
--> statement-breakpoint
CREATE TABLE "main"."login_codes" (
	"identifier" text PRIMARY KEY NOT NULL,
	"code_hash" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"sent_at" timestamp with time zone NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "main"."providers" (
	"id" text PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"data" jsonb NOT NULL,
	CONSTRAINT "providers_slug_key" UNIQUE("slug"),
	CONSTRAINT "providers_status_check" CHECK ("main"."providers"."status" in ('pending', 'approved', 'rejected'))
);
--> statement-breakpoint
CREATE TABLE "main"."review_log" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "main"."review_log_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"subject" text NOT NULL,
	"subject_id" text NOT NULL,
	"status" text NOT NULL,
	"note" text,
	"reviewer_id" text NOT NULL,
	"reviewer_label" text NOT NULL,
	"at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "main"."sessions" (
	"token_hash" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "main"."tracked_events" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "main"."tracked_events_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"name" text NOT NULL,
	"provider_id" text NOT NULL,
	"listing_id" text,
	"visitor_id" text NOT NULL,
	"at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "main"."users" (
	"id" text PRIMARY KEY NOT NULL,
	"email" text,
	"phone" text,
	"role" text DEFAULT 'provider' NOT NULL,
	"provider_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_key" UNIQUE("email"),
	CONSTRAINT "users_phone_key" UNIQUE("phone"),
	CONSTRAINT "users_role_check" CHECK ("main"."users"."role" in ('provider', 'admin')),
	CONSTRAINT "users_identifier_check" CHECK ("main"."users"."email" is not null or "main"."users"."phone" is not null)
);
--> statement-breakpoint
ALTER TABLE "main"."enquiries" ADD CONSTRAINT "enquiries_provider_id_providers_id_fk" FOREIGN KEY ("provider_id") REFERENCES "main"."providers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "main"."leads" ADD CONSTRAINT "leads_provider_id_providers_id_fk" FOREIGN KEY ("provider_id") REFERENCES "main"."providers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "main"."listings" ADD CONSTRAINT "listings_provider_id_providers_id_fk" FOREIGN KEY ("provider_id") REFERENCES "main"."providers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "main"."sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "main"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "main"."users" ADD CONSTRAINT "users_provider_id_providers_id_fk" FOREIGN KEY ("provider_id") REFERENCES "main"."providers"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "enquiries_provider_id_updated_at_idx" ON "main"."enquiries" USING btree ("provider_id","updated_at");--> statement-breakpoint
CREATE INDEX "leads_provider_id_at_idx" ON "main"."leads" USING btree ("provider_id","at");--> statement-breakpoint
CREATE INDEX "listings_provider_id_idx" ON "main"."listings" USING btree ("provider_id");--> statement-breakpoint
CREATE INDEX "listings_status_updated_at_idx" ON "main"."listings" USING btree ("status","updated_at");--> statement-breakpoint
CREATE INDEX "providers_status_idx" ON "main"."providers" USING btree ("status");--> statement-breakpoint
CREATE INDEX "review_log_subject_idx" ON "main"."review_log" USING btree ("subject","subject_id","at");--> statement-breakpoint
CREATE INDEX "sessions_user_id_idx" ON "main"."sessions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "tracked_events_provider_id_at_idx" ON "main"."tracked_events" USING btree ("provider_id","at");--> statement-breakpoint
CREATE INDEX "tracked_events_at_idx" ON "main"."tracked_events" USING btree ("at");
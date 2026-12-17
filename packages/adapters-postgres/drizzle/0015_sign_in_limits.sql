-- Sign-in limits (core auth.ts): wrong guesses count per address across new
-- codes and lock it for a while; at most so many codes a day per address.
ALTER TABLE "main"."login_codes" ADD COLUMN "failed_attempts" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "main"."login_codes" ADD COLUMN "failed_since" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "main"."login_codes" ADD COLUMN "locked_until" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "main"."login_codes" ADD COLUMN "day_count" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "main"."login_codes" ADD COLUMN "day_started" timestamp with time zone DEFAULT now() NOT NULL;
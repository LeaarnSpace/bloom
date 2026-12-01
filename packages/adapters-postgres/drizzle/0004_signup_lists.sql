ALTER TABLE "main"."waitlist" DROP CONSTRAINT "waitlist_email_key";--> statement-breakpoint
ALTER TABLE "main"."waitlist" ADD COLUMN "list" text DEFAULT 'loop' NOT NULL;--> statement-breakpoint
ALTER TABLE "main"."waitlist" ADD CONSTRAINT "waitlist_email_list_key" UNIQUE("email","list");--> statement-breakpoint
ALTER TABLE "main"."waitlist" ADD CONSTRAINT "waitlist_list_check" CHECK ("main"."waitlist"."list" in ('loop', 'roundup'));--> statement-breakpoint
-- Round-up sign-ups by email move to this table (list "roundup"). WhatsApp
-- numbers aren't copied: WhatsApp is now a channel people join themselves.
-- The design they saw wasn't recorded then.
INSERT INTO "main"."waitlist" ("email", "list", "design_id", "created_at")
SELECT "contact", 'roundup', 'unknown', "created_at"
FROM "main"."roundup_subscriptions"
WHERE "channel" = 'email' AND "unsubscribed_at" IS NULL
ON CONFLICT ("email", "list") DO NOTHING;

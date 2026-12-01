ALTER TABLE "main"."events" DROP CONSTRAINT "events_repeats_check";--> statement-breakpoint
ALTER TABLE "main"."events" ADD COLUMN "days" smallint[];--> statement-breakpoint
ALTER TABLE "main"."events" ADD CONSTRAINT "events_daily_end_check" CHECK ("main"."events"."repeats" <> 'daily' or "main"."events"."repeat_until" is not null);--> statement-breakpoint
ALTER TABLE "main"."events" ADD CONSTRAINT "events_repeats_check" CHECK ("main"."events"."repeats" in ('none', 'weekly', 'daily'));
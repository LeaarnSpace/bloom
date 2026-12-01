ALTER TABLE "main"."events" ADD COLUMN "image_focus_x" smallint;--> statement-breakpoint
ALTER TABLE "main"."events" ADD COLUMN "image_focus_y" smallint;--> statement-breakpoint
ALTER TABLE "main"."events" ADD COLUMN "image_fit" text DEFAULT 'cover' NOT NULL;--> statement-breakpoint
ALTER TABLE "main"."events" ADD CONSTRAINT "events_image_fit_check" CHECK ("main"."events"."image_fit" in ('cover', 'contain'));
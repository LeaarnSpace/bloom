ALTER TABLE "main"."events" DROP CONSTRAINT "events_image_fit_check";--> statement-breakpoint
ALTER TABLE "main"."events" DROP COLUMN "image_focus_x";--> statement-breakpoint
ALTER TABLE "main"."events" DROP COLUMN "image_focus_y";--> statement-breakpoint
ALTER TABLE "main"."events" DROP COLUMN "image_fit";--> statement-breakpoint
ALTER TABLE "main"."events" ADD COLUMN "image_card_crop" jsonb;--> statement-breakpoint
ALTER TABLE "main"."events" ADD COLUMN "image_page_crop" jsonb;
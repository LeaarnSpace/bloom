CREATE TABLE "main"."user_risk_log" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "main"."user_risk_log_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"user_id" text NOT NULL,
	"from_status" text NOT NULL,
	"to_status" text NOT NULL,
	"note" text,
	"changed_by" text NOT NULL,
	"changed_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "main"."providers" ADD COLUMN "deleted_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "main"."users" ADD COLUMN "risk_status" text DEFAULT 'CLEAR' NOT NULL;--> statement-breakpoint
ALTER TABLE "main"."users" ADD COLUMN "deleted_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "main"."users" ADD COLUMN "deleted_by" text;--> statement-breakpoint
ALTER TABLE "main"."users" ADD COLUMN "deletion_reason" text;--> statement-breakpoint
ALTER TABLE "main"."users" ADD COLUMN "original_email" text;--> statement-breakpoint
ALTER TABLE "main"."users" ADD COLUMN "anonymised_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "main"."user_risk_log" ADD CONSTRAINT "user_risk_log_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "main"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "user_risk_log_user_id_idx" ON "main"."user_risk_log" USING btree ("user_id","changed_at");--> statement-breakpoint
CREATE INDEX "users_provider_id_idx" ON "main"."users" USING btree ("provider_id");--> statement-breakpoint
CREATE INDEX "users_deleted_at_idx" ON "main"."users" USING btree ("deleted_at");--> statement-breakpoint
ALTER TABLE "main"."users" ADD CONSTRAINT "users_risk_status_check" CHECK ("main"."users"."risk_status" in ('CLEAR', 'UNDER_REVIEW', 'RESTRICTED', 'SUSPECTED_FRAUD', 'CONFIRMED_FRAUD'));
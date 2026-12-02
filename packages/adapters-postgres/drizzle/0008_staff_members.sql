CREATE TABLE "main"."staff_members" (
	"email" text PRIMARY KEY NOT NULL,
	"name" text DEFAULT '' NOT NULL,
	"role" text,
	"first_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"role_set_by" text,
	"role_set_at" timestamp with time zone,
	CONSTRAINT "staff_members_email_lower" CHECK ("main"."staff_members"."email" = lower("main"."staff_members"."email")),
	CONSTRAINT "staff_members_role_known" CHECK ("main"."staff_members"."role" is null or "main"."staff_members"."role" in ('super_admin', 'admin'))
);

CREATE TABLE "main"."locations" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "main"."locations_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"state" text NOT NULL,
	"areas" text[] DEFAULT '{}'::text[] NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "locations_state_unique" UNIQUE("state")
);
--> statement-breakpoint
-- The areas Bloom started with (the same as SEED_LOCATIONS in adapters-memory).
INSERT INTO "main"."locations" ("state", "areas") VALUES
  ('Lagos', ARRAY['Agbado/Oke-Odo','Agboyi-Ketu','Ayobo-Ipaja','Bariga','Egbe-Idimu','Ejigbo','Gbagada','Ikeja','Ikoyi','Lagos Island','Lekki','Ojodu','Surulere','Victoria Island','Yaba']),
  ('Abuja', ARRAY['Abaji','Abuja Municipal (AMAC)','Bwari','Gwagwalada','Kuje','Kwali'])
ON CONFLICT ("state") DO NOTHING;

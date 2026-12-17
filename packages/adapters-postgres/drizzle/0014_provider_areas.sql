-- Providers and listings now choose their state and area from main.locations
-- (the back office's Areas page), like events, instead of a list in the code.
-- Adds that list's areas to each state, keeping the ones already there.
INSERT INTO "main"."locations" ("state", "areas") VALUES
  ('Lagos', ARRAY['Ajah','Gbagada','Ikeja','Ikoyi','Lekki','Magodo','Ojodu','Surulere','Victoria Island','Yaba']),
  ('Abuja', ARRAY['Asokoro','Garki','Gwarinpa','Jabi','Maitama','Wuse 2']),
  ('Rivers', ARRAY['GRA','Rumuola','Trans-Amadi']),
  ('Oyo', ARRAY['Bodija','Jericho','Ring Road']),
  ('Kano', ARRAY['Nassarawa GRA','Sabon Gari']),
  ('Enugu', ARRAY['GRA','Independence Layout','New Haven']),
  ('Edo', ARRAY['GRA','Ugbowo'])
ON CONFLICT ("state") DO UPDATE SET
  "areas" = (
    SELECT array_agg(DISTINCT a ORDER BY a) FROM unnest("main"."locations"."areas" || EXCLUDED."areas") AS a
  ),
  "updated_at" = now();
--> statement-breakpoint
-- The cities that aren't state names become their state.
UPDATE "main"."providers" SET "data" = jsonb_set("data", '{city}', to_jsonb(
  CASE "data"->>'city' WHEN 'Port Harcourt' THEN 'Rivers' WHEN 'Ibadan' THEN 'Oyo' ELSE 'Edo' END
)) WHERE "data"->>'city' IN ('Port Harcourt', 'Ibadan', 'Benin City');
--> statement-breakpoint
UPDATE "main"."listings" SET
  "city" = CASE "city" WHEN 'Port Harcourt' THEN 'Rivers' WHEN 'Ibadan' THEN 'Oyo' ELSE 'Edo' END,
  "data" = jsonb_set("data", '{city}', to_jsonb(
    CASE "city" WHEN 'Port Harcourt' THEN 'Rivers' WHEN 'Ibadan' THEN 'Oyo' ELSE 'Edo' END
  ))
WHERE "city" IN ('Port Harcourt', 'Ibadan', 'Benin City');

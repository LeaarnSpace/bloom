import { createHash, timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import { scopesFromBody, type SiteScope } from "@bloom/next-app/site-scope";
import { ACTIVITIES_TAG } from "@/activities/lib/cache";
import { ADS_TAG, EVENTS_TAG } from "@/events/lib/cache";

// The back office calls this after changing an event, ad, listing or
// provider (the provider app after its own changes), so the site
// drops its cached copies (the lookups and the static pages built from them)
// and the next visitor gets fresh ones. The body may name what changed
// ({"scope": ["events"]}, see refreshSite); with none, every copy goes. Only
// callers with REVALIDATE_SECRET (the same value in both apps) are let in;
// without it set, the copies simply run out (events after 12 hours; ads,
// activities and pages hourly).
export async function POST(request: Request) {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret) return new Response("Not found", { status: 404 });
  const given = request.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  if (!same(given, secret)) return new Response("Unauthorized", { status: 401 });
  for (const scope of scopesFromBody(await request.text())) revalidateTag(TAGS[scope], { expire: 0 });
  return new Response(null, { status: 204 });
}

const TAGS: Record<SiteScope, string> = { events: EVENTS_TAG, ads: ADS_TAG, activities: ACTIVITIES_TAG };

// Compared as hashes, so neither the length nor the content leaks through timing.
const digest = (value: string) => createHash("sha256").update(value).digest();
const same = (a: string, b: string) => timingSafeEqual(digest(a), digest(b));

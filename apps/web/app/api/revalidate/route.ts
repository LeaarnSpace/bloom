import { createHash, timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import { ACTIVITIES_TAG } from "@/activities/lib/cache";
import { ADS_TAG, EVENTS_TAG } from "@/events/lib/cache";

// The back office calls this after changing an event, ad, listing or
// provider (the provider app after its own changes), so the site
// drops its cached copies (the lookups and the static pages built from them)
// and the next visitor gets fresh ones. Only callers with REVALIDATE_SECRET
// (the same value in both apps) are let in; without it set, the copies simply
// run out (events after 12 hours, ads after one, pages hourly).
export async function POST(request: Request) {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret) return new Response("Not found", { status: 404 });
  const given = request.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  if (!same(given, secret)) return new Response("Unauthorized", { status: 401 });
  revalidateTag(EVENTS_TAG, { expire: 0 });
  revalidateTag(ADS_TAG, { expire: 0 });
  revalidateTag(ACTIVITIES_TAG, { expire: 0 });
  return new Response(null, { status: 204 });
}

// Compared as hashes, so neither the length nor the content leaks through timing.
const digest = (value: string) => createHash("sha256").update(value).digest();
const same = (a: string, b: string) => timingSafeEqual(digest(a), digest(b));

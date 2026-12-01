import { createHash, timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import { EVENTS_CACHE_TAG } from "@/events/lib/catalogue";

// The back office calls this after changing an event, so What's on drops its
// cached copy and the next visitor gets a fresh one. Only callers with
// REVALIDATE_SECRET (the same value in both apps) are let in; without it set,
// the copy simply runs out after 12 hours.
export async function POST(request: Request) {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret) return new Response("Not found", { status: 404 });
  const given = request.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  if (!same(given, secret)) return new Response("Unauthorized", { status: 401 });
  revalidateTag(EVENTS_CACHE_TAG, { expire: 0 });
  return new Response(null, { status: 204 });
}

// Compared as hashes, so neither the length nor the content leaks through timing.
const digest = (value: string) => createHash("sha256").update(value).digest();
const same = (a: string, b: string) => timingSafeEqual(digest(a), digest(b));

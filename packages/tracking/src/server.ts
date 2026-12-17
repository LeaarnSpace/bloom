import { cookies } from "next/headers";
import {
  isEventName,
  ONE_YEAR_SECONDS,
  toTrackedEvents,
  trackedIds,
  type ClientEvent,
  type Services,
  type TrackedEvent,
} from "@bloom/core";
import { isBotUserAgent } from "./index";

const VISITOR_COOKIE = "bloom-vid";
const MAX_EVENTS = 50;

function parse(raw: string): ClientEvent[] {
  try {
    const body = JSON.parse(raw) as { events?: unknown };
    if (!Array.isArray(body.events)) return [];
    return body.events
      .slice(0, MAX_EVENTS)
      .filter(
        (e): e is ClientEvent =>
          typeof e === "object" &&
          e !== null &&
          isEventName(e.name) &&
          (e.listingId === undefined || typeof e.listingId === "string") &&
          (e.providerId === undefined || typeof e.providerId === "string"),
      );
  } catch {
    return [];
  }
}

// Anonymous random id so we can count unique visitors. It is pseudonymous
// personal data under the NDPA, so it must be covered by the privacy policy.
async function visitorId(): Promise<string> {
  const jar = await cookies();
  const existing = jar.get(VISITOR_COOKIE)?.value;
  if (existing) return existing;
  const id = crypto.randomUUID();
  jar.set(VISITOR_COOKIE, id, {
    path: "/",
    maxAge: ONE_YEAR_SECONDS,
    sameSite: "lax",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    domain: process.env.COOKIE_DOMAIN || undefined,
  });
  return id;
}

// Owner is always looked up server-side so a client can't inflate another
// provider's stats: one read for the listings and one for the providers named,
// however many events the page sent.
async function enrich(services: Services, events: ClientEvent[], visitor: string): Promise<TrackedEvent[]> {
  const { listingIds, providerIds } = trackedIds(events);
  const [listingOwners, providers] = await Promise.all([
    listingIds.length ? services.listings.ownersOf(listingIds) : new Map<string, string>(),
    providerIds.length ? services.providers.existingIds(providerIds) : new Set<string>(),
  ]);
  return toTrackedEvents(events, { listingOwners, providers }, visitor, new Date().toISOString());
}

export function createEventsHandler(services: Services) {
  return async function POST(request: Request): Promise<Response> {
    if (isBotUserAgent(request.headers.get("user-agent") ?? "")) return new Response(null, { status: 204 });
    const events = parse(await request.text());
    if (events.length > 0) await services.analytics.record(await enrich(services, events, await visitorId()));
    return new Response(null, { status: 204 });
  };
}

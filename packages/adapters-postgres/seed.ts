// Core is loaded file by file: Node runs this script directly and cannot follow
// the package's extensionless imports.
import { slugify } from "../core/src/slug.ts";
import { addDays, localDate, PLATFORM_TIME_ZONE } from "../core/src/time.ts";
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { eq, like, sql } from "drizzle-orm";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import pg from "pg";
import { loadLocalEnv, migrationUrl } from "./env.ts";
import { seedEvents, type SeedEvent } from "./seed/events.ts";
import { storeAdImage, syncAdImage } from "../core/src/ad-images.ts";
import { adImageVariants } from "../media/src/index.ts";
import { r2ConfigFromEnv, createR2Files } from "../adapters-r2/src/files.ts";
import {
  seedEnquiries,
  seedEvents as seedPageViews,
  seedLeads,
  seedListings,
  seedProviders,
  seedUsers,
} from "../adapters-memory/src/seed.ts";
import { ads, enquiries, events, leads, listings, providers, trackedEvents, users } from "./src/schema.ts";

// `pnpm db:seed`: fills a LOCAL database with the events drawn in Figma, so the
// What's on pages have something to show. Safe to run again: events are matched
// by slug and refreshed. It refuses to run against anything but this machine.
// `pnpm db:seed --only p7` adds just that demo provider, its sign-in account
// and its activities, and leaves everything else as it is.

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

const { only } = parseArgs({ options: { only: { type: "string" } } }).values;
if (only !== undefined && !seedProviders.some((p) => p.id === only))
  throw new Error(`No demo provider "${only}". Choose one of ${seedProviders.map((p) => p.id).join(", ")}.`);

// The back office's settings: its database and R2 (pictures go there).
loadLocalEnv();
const url = migrationUrl();
if (!url) throw new Error("No database configured: set DATABASE_DIRECT_URL in apps/backoffice/.env.local.");
if (!LOCAL_HOSTS.has(new URL(url).hostname) || process.env.VERCEL) {
  throw new Error(`db:seed only runs against a local database (got host "${new URL(url).hostname}").`);
}

const today = localDate(new Date(), PLATFORM_TIME_ZONE);

// The next `weekday` (0 = Sunday) on or after today, plus whole weeks.
function upcoming(weekday: number, weeksAhead: number): string {
  const todayWeekday = new Date(`${today}T00:00:00Z`).getUTCDay();
  return addDays(today, ((weekday - todayWeekday + 7) % 7) + weeksAhead * 7);
}

function toRow(seed: SeedEvent, slug: string): typeof events.$inferInsert {
  const { weekday, weeksAhead, ...rest } = seed as SeedEvent & { weekday?: number; weeksAhead?: number };
  return {
    ...rest,
    startDate: "startDate" in seed ? seed.startDate : upcoming(weekday!, weeksAhead!),
    timeZone: PLATFORM_TIME_ZONE,
    slug,
    status: "approved",
    source: "backoffice",
    reviewedAt: new Date(),
  };
}

// Same rule as the app: a repeated title gets the organiser's name added.
const slugs = new Set<string>();
const rows = seedEvents.map((seed) => {
  let slug = slugify(seed.title);
  if (slugs.has(slug)) slug = `${slug}-${slugify(seed.organiserName)}`;
  slugs.add(slug);
  return toRow(seed, slug);
});

const client = new pg.Client({ connectionString: url });
await client.connect();
try {
  const db = drizzle({ client });
  const done = only ? await seedAccounts(db, only) : await seedAll(db);
  console.log(`db:seed: ${done} in ${new URL(url).host}${new URL(url).pathname}.`);
} finally {
  await client.end();
}

async function seedAll(db: NodePgDatabase): Promise<string> {
  // Every column except the key and created_at is refreshed from the seed.
  const columns = Object.entries(events).filter(
    ([key, column]) =>
      typeof column === "object" && column && "name" in column && !["id", "slug", "createdAt"].includes(key),
  ) as [string, { name: string }][];
  const set = Object.fromEntries(columns.map(([key, column]) => [key, sql.raw(`excluded."${column.name}"`)]));
  await db.insert(events).values(rows).onConflictDoUpdate({ target: events.slug, set });
  const ad = await seedAd(db);
  const demo = await seedDemo(db);
  return `${rows.length} events, ${ad} and ${demo}`;
}

// The provider-app demo (the same data the apps show without a database):
// providers, listings, sign-in accounts, enquiries, leads and 30 days of page
// views. Records are matched by id and refreshed; page views are replaced.
// Seed file references (logo, certificates) point at files that don't exist,
// so those links show "Not found".
function json(v: unknown): Record<string, unknown> {
  return JSON.parse(JSON.stringify(v));
}

// Providers with their activities and sign-in accounts: all of them, or one.
async function seedAccounts(db: NodePgDatabase, only?: string): Promise<string> {
  const chosen = seedProviders.filter((p) => !only || p.id === only);
  const activities = seedListings.filter((l) => !only || l.providerId === only);
  for (const p of chosen) {
    const { id, slug, name, status, createdAt, deletedAt, ...data } = p;
    const row = {
      slug,
      name,
      status,
      createdAt: new Date(createdAt),
      deletedAt: deletedAt ? new Date(deletedAt) : null,
      data: json(data),
    };
    await db
      .insert(providers)
      .values({ id, ...row })
      .onConflictDoUpdate({ target: providers.id, set: row });
  }
  for (const l of activities) {
    const { id, providerId, status, pausedAt, createdAt, updatedAt, ...data } = l;
    const row = {
      providerId,
      status,
      pausedAt: pausedAt ? new Date(pausedAt) : null,
      createdAt: new Date(createdAt),
      updatedAt: new Date(updatedAt),
      title: l.title,
      category: l.category,
      city: l.city,
      priceAmount: l.price?.amount ?? null,
      lat: l.location.lat,
      lng: l.location.lng,
      data: json(data),
    };
    await db
      .insert(listings)
      .values({ id, ...row })
      .onConflictDoUpdate({ target: listings.id, set: row });
  }
  let logins = 0;
  for (const [i, u] of seedUsers.entries()) {
    if (only && u.providerId !== only) continue;
    logins++;
    const { createdAt, deletedAt, anonymisedAt, ...rest } = u;
    await db
      .insert(users)
      .values({
        id: `seed-u${i + 1}`,
        ...rest,
        role: "provider",
        ...(createdAt && { createdAt: new Date(createdAt) }),
        deletedAt: deletedAt ? new Date(deletedAt) : null,
        anonymisedAt: anonymisedAt ? new Date(anonymisedAt) : null,
      })
      .onConflictDoNothing();
  }
  return `demo data (providers: ${chosen.length}, listings: ${activities.length}, logins: ${logins})`;
}

async function seedDemo(db: NodePgDatabase): Promise<string> {
  const accounts = await seedAccounts(db);
  for (const e of seedEnquiries) {
    const { id, providerId, listingId, status, createdAt, updatedAt, ...data } = e;
    const row = {
      providerId,
      listingId,
      status,
      createdAt: new Date(createdAt),
      updatedAt: new Date(updatedAt),
      data: json(data),
    };
    await db
      .insert(enquiries)
      .values({ id, ...row })
      .onConflictDoUpdate({ target: enquiries.id, set: row });
  }
  for (const l of seedLeads) {
    const { id, providerId, listingId, at, ...data } = l;
    const row = { providerId, listingId, at: new Date(at), data: json(data) };
    await db
      .insert(leads)
      .values({ id, ...row })
      .onConflictDoUpdate({ target: leads.id, set: row });
  }
  await db.delete(trackedEvents).where(like(trackedEvents.visitorId, "seed-%"));
  await db
    .insert(trackedEvents)
    .values(seedPageViews.map((e) => ({ ...e, listingId: e.listingId ?? null, at: new Date(e.at) })));
  return `${accounts}, ${seedPageViews.length} page views`;
}

// The sponsored ad drawn in Figma, live for the next two months. Its picture
// goes to R2 like an upload (private copies, plus the CDN bucket when
// R2_PUBLIC_BUCKET and R2_PUBLIC_URL are set), so it needs R2 settings.
async function seedAd(db: NodePgDatabase): Promise<string> {
  const r2 = r2ConfigFromEnv();
  if (!r2) return "no ad (R2 isn't configured in apps/backoffice/.env.local)";
  const files = createR2Files(r2, "ads");
  const publicBucket = process.env.R2_PUBLIC_BUCKET;
  const publicUrl = process.env.R2_PUBLIC_URL;
  const publicFiles =
    publicBucket && publicUrl
      ? {
          storage: createR2Files({ ...r2, bucket: publicBucket }, "ads", {
            cacheControl: "public, max-age=31536000, immutable",
          }),
          baseUrl: publicUrl,
        }
      : undefined;

  const imageKey = "ads/seed-sponsored-ad";
  const bytes = readFileSync(new URL("./seed/sponsored-ad.jpg", import.meta.url));
  await storeAdImage(files, imageKey, {
    original: { name: "sponsored-ad.jpg", contentType: "image/jpeg", bytes },
    variants: await adImageVariants(bytes),
  });
  await syncAdImage({ files, publicFiles }, { status: "approved", imageKey });

  const name = "Demo: Mom & Baby Shop";
  const ad = {
    name,
    advertiser: "Mom & Baby Shop",
    slot: "events_listing",
    imageKey,
    altText: "Make it easy and fun with us. Visit our store.",
    linkUrl: "https://example.com/",
    startsOn: today,
    endsOn: addDays(today, 60),
    status: "approved",
    reviewNote: "Seed data.",
    reviewedAt: new Date(),
  };
  const [existing] = await db.select({ id: ads.id }).from(ads).where(eq(ads.name, name));
  if (existing) await db.update(ads).set(ad).where(eq(ads.id, existing.id));
  else await db.insert(ads).values(ad);
  return publicFiles ? "1 ad (picture on the CDN)" : "1 ad (picture private; no public bucket set)";
}

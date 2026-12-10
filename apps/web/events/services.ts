import { createMemoryAdServices, createMemoryEventServices } from "@bloom/adapters-memory";
import { createPostgresAdServices, createPostgresEventServices } from "@bloom/adapters-postgres";
import { r2FilesFromEnv, r2PublicFilesFromEnv } from "@bloom/adapters-r2";
import type { AdServices, EventServices } from "@bloom/core";
import { app } from "@/services";

// What's on (events and ads) lives in Postgres, on the same pool as the rest
// of bloom.ng. Created on first use, so building never needs a database; kept
// on globalThis so dev reloads keep them.
const g = globalThis as { bloomEventServices?: EventServices; bloomAdServices?: AdServices };

// Without a database (local development only): demo events in memory, per
// process. The back office keeps its own copy, so its changes don't show here.
function withoutDatabase<T>(memory: () => T): T {
  if (process.env.VERCEL_ENV) throw new Error("DATABASE_POOLED_URL is not set. Events are read from Postgres.");
  return memory();
}

export const services = (): EventServices =>
  (g.bloomEventServices ??= app.database
    ? createPostgresEventServices(app.database)
    : withoutDatabase(() => createMemoryEventServices()));

export const adServices = (): AdServices =>
  (g.bloomAdServices ??= app.database
    ? createPostgresAdServices(app.database, r2FilesFromEnv("ads"), r2PublicFilesFromEnv("ads"))
    : withoutDatabase(() => createMemoryAdServices()));

// Event pictures (Bloom's copies). Read here only where there's no public
// bucket (local development); otherwise pages load them from the CDN.
export const eventPictureFiles = () => r2FilesFromEnv("events");

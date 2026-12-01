import { createPostgresAdServices, createPostgresEventServices, type Database } from "@bloom/adapters-postgres";
import { r2FilesFromEnv, r2PublicFilesFromEnv } from "@bloom/adapters-r2";
import type { AdServices, EventServices } from "@bloom/core";
import { app } from "@/services";

// What's on (events and ads) lives only in Postgres, on the same pool as the
// rest of bloom.ng. Created on first use, so building never needs a database.
const g = globalThis as { bloomEventServices?: EventServices; bloomAdServices?: AdServices };

function database(): Database {
  if (app.database) return app.database;
  throw new Error("DATABASE_POOLED_URL is not set. Events are read from Postgres (see .env.example).");
}

export const services = (): EventServices => (g.bloomEventServices ??= createPostgresEventServices(database()));
export const adServices = (): AdServices =>
  (g.bloomAdServices ??= createPostgresAdServices(database(), r2FilesFromEnv("ads"), r2PublicFilesFromEnv("ads")));

// Event pictures (Bloom's copies). Read here only where there's no public
// bucket (local development); otherwise pages load them from the CDN.
export const eventPictureFiles = () => r2FilesFromEnv("events");

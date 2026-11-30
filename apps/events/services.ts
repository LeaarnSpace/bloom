import {
  createDatabase,
  createPostgresAdServices,
  createPostgresEventServices,
  type Database,
} from "@bloom/adapters-postgres";
import { r2FilesFromEnv, r2PublicFilesFromEnv } from "@bloom/adapters-r2";
import type { AdServices, EventServices } from "@bloom/core";

// The one place adapters are chosen. Kept on globalThis so the database pool
// survives dev reloads and is shared by pages, route handlers and actions.
const g = globalThis as { bloomDatabase?: Database; bloomEventServices?: EventServices; bloomAdServices?: AdServices };

// Created on first use, so building the app never needs a database.
function database(): Database {
  if (g.bloomDatabase) return g.bloomDatabase;
  const url = process.env.DATABASE_POOLED_URL;
  if (!url) throw new Error("DATABASE_POOLED_URL is not set. Events are read from Postgres (see .env.example).");
  return (g.bloomDatabase = createDatabase(url).db);
}

export const services = (): EventServices => (g.bloomEventServices ??= createPostgresEventServices(database()));
export const adServices = (): AdServices =>
  (g.bloomAdServices ??= createPostgresAdServices(database(), r2FilesFromEnv("ads"), r2PublicFilesFromEnv("ads")));

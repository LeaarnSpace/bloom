import {
  createMemoryAdServices,
  createMemoryEventServices,
  createMemoryLocations,
  createMemoryStaffDirectory,
} from "@bloom/adapters-memory";
import {
  createPostgresAdServices,
  createPostgresEventServices,
  createPostgresLocations,
  createPostgresStaffDirectory,
} from "@bloom/adapters-postgres";
import { r2FilesFromEnv, r2PublicFilesFromEnv } from "@bloom/adapters-r2";
import type { AdServices, EventServices, Locations, Services, StaffDirectory } from "@bloom/core";
import { createAppServices, type AppServices } from "@bloom/services";

// Stores are chosen in one place for every app (packages/services): Postgres
// when DATABASE_POOLED_URL is set, demo data in memory otherwise. Kept on
// globalThis so the database pool survives dev reloads and is shared by pages
// and route handlers. Staff sign in with Google (lib/staff-auth.ts), not
// through services.auth.
const g = globalThis as { bloomApp?: AppServices };
const app = (g.bloomApp ??= createAppServices());
export const services: Services = app.services;

// Events ("What's on") and ads live in Postgres, shared with the web app.
// Without a database (local development only) they are demo data in memory,
// per process: the web app keeps its own copy, so changes here don't show there.
const gd = globalThis as { bloomEventServices?: EventServices; bloomAdServices?: AdServices };

function withoutDatabase<T>(memory: () => T): T {
  if (process.env.VERCEL_ENV) throw new Error("DATABASE_POOLED_URL is not set. Events and ads are stored in Postgres.");
  return memory();
}

export const eventServices = (): EventServices =>
  (gd.bloomEventServices ??= app.database
    ? createPostgresEventServices(app.database)
    : withoutDatabase(() => createMemoryEventServices()));

// Event pictures: Bloom's own copies, kept under "events/" (see lib/event-picture.ts).
export const eventPictureStores = () => ({
  files: r2FilesFromEnv("events"),
  publicFiles: r2PublicFilesFromEnv("events"),
});

export const adServices = (): AdServices =>
  (gd.bloomAdServices ??= app.database
    ? createPostgresAdServices(app.database, r2FilesFromEnv("ads"), r2PublicFilesFromEnv("ads"))
    : withoutDatabase(() => createMemoryAdServices()));

// Back-office staff and their roles (lib/auth.ts). In memory without a
// database, so local sign-in still works (only SUPER_ADMIN_EMAILS get in).
const gs = globalThis as { bloomStaff?: StaffDirectory };
export const staffDirectory = (): StaffDirectory =>
  (gs.bloomStaff ??= app.database ? createPostgresStaffDirectory(app.database) : createMemoryStaffDirectory());

// The areas staff pick for events, one row per state (the Areas page). In
// memory without a database, starting from Lagos and Abuja's areas.
const gl = globalThis as { bloomLocations?: Locations };
export const locations = (): Locations =>
  (gl.bloomLocations ??= app.database ? createPostgresLocations(app.database) : createMemoryLocations());


import type { AdServices, EventServices, Locations, Services, StaffDirectory } from "@bloom/core";
import { createAppServices, type AppServices } from "@bloom/services";

// Stores are chosen in one place for every app (packages/services): Postgres
// when DATABASE_POOLED_URL is set, demo data in memory otherwise. Kept on
// globalThis so the database pool survives dev reloads and is shared by pages
// and route handlers. Staff sign in with Google (lib/staff-auth.ts), not
// through services.auth.
const g = globalThis as { bloomAppServices?: AppServices };
const app = (g.bloomAppServices ??= createAppServices());
export const services: Services = app.services;

// Events ("What's on") and ads live in Postgres, shared with the web app.
// Without a database (local development only) they are demo data in memory,
// per process: the web app keeps its own copy, so changes here don't show there.
export const eventServices = (): EventServices => app.events();

// Event pictures: Bloom's own copies, kept under "events/" (see lib/event-picture.ts).
export const eventPictureStores = () => app.eventPictures();

export const adServices = (): AdServices => app.ads();

// Back-office staff and their roles (lib/auth.ts). In memory without a
// database, so local sign-in still works (only SUPER_ADMIN_EMAILS get in).
export const staffDirectory = (): StaffDirectory => app.staff();

// The states and areas staff keep on the Areas page, for events, providers and listings.
export const locations = (): Locations => services.locations;

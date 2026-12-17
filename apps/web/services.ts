import type { Services } from "@bloom/core";
import { createAppServices, type AppServices } from "@bloom/services";

// Stores are chosen in one place for every app (packages/services): Postgres
// when DATABASE_POOLED_URL is set, demo data in memory otherwise. Kept on
// globalThis so the database pool survives dev reloads and is shared by the
// main pages and What's on (events/services.ts).
const g = globalThis as { bloomAppServices?: AppServices };
export const app = (g.bloomAppServices ??= createAppServices());
export const services: Services = app.services;

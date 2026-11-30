import { createAppServices } from "@bloom/services";
import type { Services } from "@bloom/core";

// Stores are chosen in one place for every app (packages/services): Postgres
// when DATABASE_POOLED_URL is set, demo data in memory otherwise. Kept on
// globalThis so the database pool survives dev reloads.
const g = globalThis as { bloomServices?: Services };
export const services: Services = (g.bloomServices ??= createAppServices().services);

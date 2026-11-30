import { fileURLToPath } from "node:url";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";
import { loadLocalEnv, migrationUrl } from "./env.ts";

// Applies pending migrations from ./drizzle, in order, each recorded in
// drizzle.__drizzle_migrations so it runs once. Only the back office runs it:
// before every back-office build (turbo.json: @bloom/backoffice#build depends on
// db:migrate), and via `pnpm db:migrate`, with apps/backoffice/.env.local. The
// other apps only read and write data, so deploy the back office first when the
// schema changes.
//
// No database configured: a production deploy fails (the back office needs it);
// anything else (local, preview) skips.

loadLocalEnv();
const url = migrationUrl();

if (!url) {
  if (process.env.VERCEL_ENV === "production") {
    throw new Error("No database configured: set DATABASE_POOLED_URL and DATABASE_DIRECT_URL.");
  }
  console.log("db:migrate: no database configured, skipping.");
} else {
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    await migrate(drizzle({ client }), { migrationsFolder: fileURLToPath(new URL("./drizzle", import.meta.url)) });
    console.log(`db:migrate: up to date (${new URL(url).host}).`);
  } finally {
    await client.end();
  }
}

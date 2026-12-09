import { createMemoryFiles, createMemoryServices } from "@bloom/adapters-memory";
import { createDatabase, createPostgresServices, type Database } from "@bloom/adapters-postgres";
import { createR2Files, r2ConfigFromEnv, r2FilesFromEnv, r2PublicFilesFromEnv } from "@bloom/adapters-r2";
import { parseIdentifier, type CodeSender, type FileStorage, type Services } from "@bloom/core";
import { emailCodeSender, emailContextFromEnv, mailerFromEnv, type AfterResponse } from "./email";

// The one place the web, provider and back-office apps get their stores from,
// chosen by the environment:
//
// - DATABASE_POOLED_URL set: everything in Postgres, shared by all three apps
//   (a provider who signs up in the provider app is what the back office reviews).
// - Not set: demo data in memory, per process. Local development only; a
//   deployed site must have a database.
//
// Uploads go to Cloudflare R2 when it's configured. Without it they are kept in
// memory locally; on Vercel an upload fails with a clear "R2 is not configured".

type Env = Record<string, string | undefined>;

const onVercel = (env: Env) => !!env.VERCEL_ENV;

function adminIdentifiers(env: Env): string[] {
  return (env.ADMIN_IDENTIFIERS ?? "")
    .split(",")
    .map((raw) => parseIdentifier(raw)?.value)
    .filter((v) => v !== undefined);
}

// Sign-in codes go out as an email (see email.ts for how it's sent).
function codeSender(env: Env, options: AppServicesOptions): CodeSender {
  return emailCodeSender(mailerFromEnv(env), emailContextFromEnv(env), options.afterResponse);
}

function uploads(env: Env): FileStorage {
  const r2 = r2ConfigFromEnv(env);
  if (r2) return createR2Files(r2, "documents");
  return onVercel(env) ? r2FilesFromEnv("documents", env) : createMemoryFiles([]);
}

export interface AppServices {
  services: Services;
  // The shared pool, for the stores that live only in Postgres (events, ads).
  database?: Database;
}

export interface AppServicesOptions {
  /** Next's `after`: emails then go out after the response instead of holding it up. */
  afterResponse?: AfterResponse;
}

export function createAppServices(env: Env = process.env, options: AppServicesOptions = {}): AppServices {
  const url = env.DATABASE_POOLED_URL;
  const files = uploads(env);
  // Approved logos and covers are copied here (core pictures.ts).
  const publicFiles = r2PublicFilesFromEnv("documents", env);

  if (url) {
    const database = createDatabase(url).db;
    return {
      database,
      services: createPostgresServices(database, {
        sender: codeSender(env, options),
        adminIdentifiers: adminIdentifiers(env),
        files,
        publicFiles,
      }),
    };
  }
  if (onVercel(env)) throw new Error("DATABASE_POOLED_URL is not set. A deployed app needs the database.");
  const services = createMemoryServices({ sender: codeSender(env, options), adminIdentifiers: adminIdentifiers(env) });
  if (r2ConfigFromEnv(env)) services.files = files;
  services.publicFiles = publicFiles;
  return { services };
}
export { emailCodeSender, emailContextFromEnv, mailerFromEnv, type AfterResponse } from "./email";

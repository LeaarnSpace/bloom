import {
  createMemoryAdServices,
  createMemoryEventServices,
  createMemoryFiles,
  createMemoryServices,
  createMemoryStaffDirectory,
} from "@bloom/adapters-memory";
import {
  createDatabase,
  createPostgresAdServices,
  createPostgresEventServices,
  createPostgresServices,
  createPostgresStaffDirectory,
  type Database,
} from "@bloom/adapters-postgres";
import { createR2Files, r2ConfigFromEnv, r2FilesFromEnv, r2PublicFilesFromEnv } from "@bloom/adapters-r2";
import {
  parseIdentifier,
  type AdServices,
  type CodeSender,
  type EventServices,
  type FileStorage,
  type PublicFiles,
  type Services,
  type StaffDirectory,
} from "@bloom/core";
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
  // The shared pool, when there is a database.
  database?: Database;
  // What's on: events and ads, shared by the web app and the back office, and
  // the back office's staff. Created on first use, so building never needs a
  // database. Without one (local development only) they are demo data in
  // memory, per process: each app keeps its own copy.
  events(): EventServices;
  ads(): AdServices;
  staff(): StaffDirectory;
  /** Event pictures: Bloom's own copies, kept under "events/" (private, and the CDN bucket when set). */
  eventPictures(): { files: FileStorage; publicFiles?: PublicFiles };
}

export interface AppServicesOptions {
  /** Next's `after`: emails then go out after the response instead of holding it up. */
  afterResponse?: AfterResponse;
}

// `make` on the first call, the same store after.
function once<T>(make: () => T): () => T {
  let made: { value: T } | undefined;
  return () => (made ??= { value: make() }).value;
}

export function createAppServices(env: Env = process.env, options: AppServicesOptions = {}): AppServices {
  const url = env.DATABASE_POOLED_URL;
  const files = uploads(env);
  // Approved logos and covers are copied here (core pictures.ts).
  const publicFiles = r2PublicFilesFromEnv("documents", env);
  const eventPictures = once(() => ({
    files: r2FilesFromEnv("events", env),
    publicFiles: r2PublicFilesFromEnv("events", env),
  }));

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
      events: once(() => createPostgresEventServices(database)),
      ads: once(() => createPostgresAdServices(database, r2FilesFromEnv("ads", env), r2PublicFilesFromEnv("ads", env))),
      staff: once(() => createPostgresStaffDirectory(database)),
      eventPictures,
    };
  }
  if (onVercel(env)) throw new Error("DATABASE_POOLED_URL is not set. A deployed app needs the database.");
  const services = createMemoryServices({ sender: codeSender(env, options), adminIdentifiers: adminIdentifiers(env) });
  if (r2ConfigFromEnv(env)) services.files = files;
  services.publicFiles = publicFiles;
  return {
    services,
    events: once(() => createMemoryEventServices()),
    ads: once(() => createMemoryAdServices()),
    staff: once(() => createMemoryStaffDirectory()),
    eventPictures,
  };
}
export { emailCodeSender, emailContextFromEnv, mailerFromEnv, type AfterResponse } from "./email";

import type { CodeSender, FileStorage, PublicFiles, Services } from "@bloom/core";
import { createPostgresAccounts } from "./accounts";
import { createPostgresAuth } from "./auth";
import type { Database } from "./client";
import { createPostgresEnquiries } from "./enquiries";
import { createPostgresListings } from "./listings";
import { createPostgresLocations } from "./locations";
import { createPostgresPlans } from "./plans";
import { createPostgresProviders } from "./providers";
import { createPostgresAnalytics, createPostgresPlatformStats, createPostgresReviewLog } from "./stats";
import { createPostgresWaitlist } from "./waitlist";

export interface PostgresServicesOptions {
  // Delivers sign-in codes (email or SMS).
  sender: CodeSender;
  adminIdentifiers?: string[];
  // Uploads live outside the database (Cloudflare R2).
  files: FileStorage;
  publicFiles?: PublicFiles;
}

/** Everything the web, provider and back-office apps share, stored in Postgres. */
export function createPostgresServices(db: Database, options: PostgresServicesOptions): Services {
  const listings = createPostgresListings(db);
  const analytics = createPostgresAnalytics(db);
  return {
    auth: createPostgresAuth(db, { sender: options.sender, adminIdentifiers: options.adminIdentifiers }),
    listings,
    listingSearch: listings,
    providers: createPostgresProviders(db),
    analytics,
    providerStats: analytics,
    waitlist: createPostgresWaitlist(db),
    files: options.files,
    publicFiles: options.publicFiles,
    enquiries: createPostgresEnquiries(db),
    platformStats: createPostgresPlatformStats(db),
    reviewLog: createPostgresReviewLog(db),
    plans: createPostgresPlans(db),
    accounts: createPostgresAccounts(db),
    locations: createPostgresLocations(db),
  };
}

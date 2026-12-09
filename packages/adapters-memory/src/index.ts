import type { Services, TrackedEvent } from "@bloom/core";
import { consoleCodeSender, createMemoryAuth, type MemoryAuthOptions } from "./auth";
import { createMemoryAnalytics } from "./analytics";
import { createMemoryEnquiries } from "./enquiries";
import { createMemoryFiles } from "./files";
import { createMemoryListings } from "./listings";
import { createMemoryPlatformStats } from "./platform-stats";
import { createMemoryPlans } from "./plans";
import { createMemoryProviders } from "./providers";
import { createMemoryReviewLog } from "./review-log";
import { createMemoryWaitlist } from "./waitlist";
import { seedEnquiries, seedEvents, seedFiles, seedLeads, seedListings, seedProviders, seedUsers } from "./seed";

export { consoleCodeSender, createMemoryAuth } from "./auth";
export { createMemoryAnalytics } from "./analytics";
export { createMemoryEnquiries } from "./enquiries";
export { createMemoryFiles } from "./files";
export { createMemoryListings } from "./listings";
export { createMemoryPlatformStats } from "./platform-stats";
export { createMemoryProviders } from "./providers";
export { createMemoryReviewLog } from "./review-log";
export { createMemoryStaffDirectory } from "./staff";
export { createMemoryLocations, SEED_LOCATIONS } from "./locations";
export { createMemoryPlans } from "./plans";
export { createMemoryWaitlist } from "./waitlist";
export { seedEnquiries, seedEvents, seedFiles, seedLeads, seedListings, seedProviders, seedUsers } from "./seed";

export function createMemoryServices(auth: Partial<MemoryAuthOptions> = {}): Services {
  const listings = createMemoryListings(seedListings);
  const providers = createMemoryProviders(seedProviders);
  // Shared so platform stats read the same events the analytics sink records.
  const events: TrackedEvent[] = [...seedEvents];
  const analytics = createMemoryAnalytics(events);
  return {
    auth: createMemoryAuth({ sender: consoleCodeSender, seedUsers, ...auth }),
    listings,
    listingSearch: listings,
    providers,
    analytics,
    providerStats: analytics,
    waitlist: createMemoryWaitlist(),
    files: createMemoryFiles(seedFiles),
    enquiries: createMemoryEnquiries({ enquiries: seedEnquiries, leads: seedLeads }),
    platformStats: createMemoryPlatformStats({ providers, listings, events }),
    reviewLog: createMemoryReviewLog(),
    plans: createMemoryPlans(),
  };
}

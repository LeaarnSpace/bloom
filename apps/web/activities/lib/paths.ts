import { routes } from "@bloom/design-kit";
import { categoryBySlug, type CategorySlug } from "@bloom/core";

// Activities live at bloom.ng/activities, each category at /activities/<slug>,
// an activity at /listings/<id> and a provider at /providers/<slug>.

/** The category a path is for ("/activities/stem" → "stem"); undefined for /activities itself. */
export function categoryOfPath(path: string): CategorySlug | undefined {
  const [base, slug] = path.split("/").filter(Boolean);
  return base === "activities" && slug ? categoryBySlug(slug)?.slug : undefined;
}

export const activityHref = (activity: { id: string }) => routes.listing(activity.id);
export const providerHref = (provider: { slug: string }) => routes.provider(provider.slug);

/** The current activities (card fields) as a cached JSON file, by Lagos day. */
export const catalogueUrl = (today: string) => `/api/activities/${today}`;

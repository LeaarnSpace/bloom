export const routes = {
  home: () => "/",
  /** What's on (apps/web/app/(events)). */
  events: () => "/events",
  /** Activities, all or in one category (apps/web/activities). */
  activities: (category?: string) => (category ? `/activities/${category}` : "/activities"),
  listing: (id: string) => `/listings/${encodeURIComponent(id)}`,
  provider: (slug: string) => `/providers/${encodeURIComponent(slug)}`,
};

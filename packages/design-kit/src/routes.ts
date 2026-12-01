export const routes = {
  home: () => "/",
  /** What's on (apps/web/app/(events)). */
  events: () => "/events",
  listing: (id: string) => `/listings/${encodeURIComponent(id)}`,
  provider: (slug: string) => `/providers/${encodeURIComponent(slug)}`,
};

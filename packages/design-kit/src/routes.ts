export const routes = {
  home: () => "/",
  /** What's on, served by apps/events under this path. */
  events: () => "/events",
  listing: (id: string) => `/listings/${encodeURIComponent(id)}`,
  provider: (slug: string) => `/providers/${encodeURIComponent(slug)}`,
};

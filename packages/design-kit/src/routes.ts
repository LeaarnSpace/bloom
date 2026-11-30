export const routes = {
  home: () => "/",
  /** What's on: redirects to the events app's own domain (events.bloom.ng). */
  events: () => "/events",
  listing: (id: string) => `/listings/${encodeURIComponent(id)}`,
  provider: (slug: string) => `/providers/${encodeURIComponent(slug)}`,
};

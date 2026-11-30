// The What's on app is served under bloom.ng/events (next.config basePath).
// Next adds the prefix to <Link> and redirects itself; anything built by hand
// (share links, calendar files) adds it here.
export const BASE_PATH = "/events";

export const withBase = (path: string) => `${BASE_PATH}${path === "/" ? "" : path}`;

// What's on lives at bloom.ng/events (app/(events)/events). Every link the
// events pages build goes through withBase, so the prefix is in one place:
// withBase("/") is "/events", withBase("/?view=month") is "/events?view=month",
// withBase("/some-event") is "/events/some-event".
export const BASE_PATH = "/events";

export const withBase = (path: string) =>
  path === "/" || path.startsWith("/?") || path.startsWith("/#")
    ? `${BASE_PATH}${path.slice(1)}`
    : `${BASE_PATH}${path}`;

/** The upcoming events (card fields) from a Lagos day, as a cached JSON file, for views the page wasn't built with. */
export const catalogueUrl = (today: string) => `/api/events/upcoming/${today}`;

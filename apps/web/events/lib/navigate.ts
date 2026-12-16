import { BASE_PATH } from "./paths";
import { periodOfPath } from "./periods";

// Moving between date views and filters on the What's on page changes only
// the URL: Next.js passes pushState on to useSearchParams, and the page
// reworks the results from the events it already has. No server request, so
// it's instant; the back button and shared links still work.

/** Is this on the What's on listing itself (or its /events/today pages), not an event page? */
export const isListing = (path: string) => path === BASE_PATH || path === `${BASE_PATH}/` || !!periodOfPath(path);

/** Show a listing URL ("/events?…") without asking the server. */
export function goTo(href: string) {
  window.history.pushState(null, "", href);
}

/** A plain left click, which the page may handle itself (not a new tab or window). */
export const isPlainClick = (e: React.MouseEvent) =>
  e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && !e.defaultPrevented;

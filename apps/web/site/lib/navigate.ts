// Moving between date views and filters on a listing (What's on, activities)
// changes only the URL: Next.js passes pushState on to useSearchParams, and the
// page reworks the results from what it already has. No server request, so
// it's instant; the back button and shared links still work.

/** Show a listing URL ("/events?…") without asking the server. */
export function goTo(href: string) {
  window.history.pushState(null, "", href);
}

/** A plain left click, which the page may handle itself (not a new tab or window). */
export const isPlainClick = (e: React.MouseEvent) =>
  e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && !e.defaultPrevented;

import { routes } from "./routes";

// The site's main menu, the same on the home page (every design) and on What's
// on, so it reads identically wherever a visitor is. Add items here as their
// pages are built. Each design turns an id into its own link (What's on lives
// under /events, and "Contact us" is the contact email when one is set);
// an item without a link shows as plain text.
export const SITE_NAV = [
  { id: "about", label: "About" },
  { id: "events", label: "Events" },
  { id: "contact", label: "Contact us" },
] as const;

export type SiteNavId = (typeof SITE_NAV)[number]["id"];

/**
 * Where a menu item goes: What's on, or the contact email when one is set.
 * Undefined (shown as plain text) for pages not built yet, like About.
 */
export function siteNavHref(id: SiteNavId, contactEmail?: string): string | undefined {
  if (id === "events") return routes.events();
  if (id === "contact") return contactEmail ? `mailto:${contactEmail}` : undefined;
  return undefined;
}

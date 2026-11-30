// The site's main menu, the same on the home page (every design) and on What's
// on, so it reads identically wherever a visitor is. Add items here as their
// pages are built. Each app turns an id into its own link (the events app
// lives under /events, and "Contact us" is the contact email when one is set);
// an item without a link shows as plain text.
export const SITE_NAV = [
  { id: "about", label: "About" },
  { id: "events", label: "Events" },
  { id: "contact", label: "Contact us" },
] as const;

export type SiteNavId = (typeof SITE_NAV)[number]["id"];

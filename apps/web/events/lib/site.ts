import { contactEmail } from "@/lib/contact";
import { providerAppUrl } from "@/lib/provider-app";

const mailto = (subject?: string) => {
  const email = contactEmail();
  if (!email) return undefined;
  return subject ? `mailto:${email}?subject=${encodeURIComponent(subject)}` : `mailto:${email}`;
};

// The public address, for links that leave the site (PUBLIC_SITE_URL, as in emails).
const origin = () => process.env.PUBLIC_SITE_URL || "https://bloom.ng";

// Links to the rest of bloom.ng (the same app), and the provider app.
export const siteUrl = {
  origin,
  providerApp: providerAppUrl,
  home: () => "/",
  contactEmail,
  contact: () => mailto(),
  // "List your event" emails Bloom (the same address as Contact); there's no
  // listing form for organisers yet.
  listEvent: () => mailto("Listing an event on Bloom"),
};

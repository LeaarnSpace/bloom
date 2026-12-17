import { contactEmail } from "@/lib/contact";
import { providerAppUrl } from "@/lib/provider-app";

const mailto = (subject?: string) => {
  const email = contactEmail();
  if (!email) return undefined;
  return subject ? `mailto:${email}?subject=${encodeURIComponent(subject)}` : `mailto:${email}`;
};

// Links to the rest of bloom.ng (the same app), and the provider app.
export const siteUrl = {
  providerApp: providerAppUrl,
  home: () => "/",
  contactEmail,
  contact: () => mailto(),
  // "List your event" emails Bloom (the same address as Contact); there's no
  // listing form for organisers yet.
  listEvent: () => mailto("Listing an event on Bloom"),
  // "Report a concern" on an activity, provider or event page: an email to
  // Bloom; undefined without an address.
  report: (about: string) => mailto(`A concern about ${about}`),
};

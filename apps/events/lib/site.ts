// Links back to the main site, which is on another domain (bloom.ng; locally
// SITE_URL=http://localhost:3900).
const base = () => (process.env.SITE_URL || "https://bloom.ng").replace(/\/$/, "");

export const siteUrl = {
  home: () => `${base()}/`,
  contactEmail: () => process.env.CONTACT_EMAIL || undefined,
  contact: () => (process.env.CONTACT_EMAIL ? `mailto:${process.env.CONTACT_EMAIL}` : undefined),
};

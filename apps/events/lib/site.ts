// Links back to the main site. Locally the apps run on different ports, so
// SITE_URL (e.g. http://localhost:3900) points them at it; in production
// both share bloom.ng and the paths alone are enough.
const base = () => process.env.SITE_URL ?? "";

export const siteUrl = {
  home: () => `${base()}/`,
  contactEmail: () => process.env.CONTACT_EMAIL || undefined,
  contact: () => (process.env.CONTACT_EMAIL ? `mailto:${process.env.CONTACT_EMAIL}` : undefined),
};

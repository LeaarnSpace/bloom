// Links to the rest of bloom.ng (the same app).
export const siteUrl = {
  home: () => "/",
  contactEmail: () => process.env.CONTACT_EMAIL || undefined,
  contact: () => (process.env.CONTACT_EMAIL ? `mailto:${process.env.CONTACT_EMAIL}` : undefined),
};

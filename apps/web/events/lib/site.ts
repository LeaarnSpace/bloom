// Links to the rest of bloom.ng (the same app).
export const siteUrl = {
  home: () => "/",
  contactEmail: () => process.env.CONTACT_EMAIL || undefined,
  contact: () => (process.env.CONTACT_EMAIL ? `mailto:${process.env.CONTACT_EMAIL}` : undefined),
  // "List your event" emails Bloom (the same address as Contact); there's no
  // listing form for organisers yet.
  listEvent: () =>
    process.env.CONTACT_EMAIL
      ? `mailto:${process.env.CONTACT_EMAIL}?subject=${encodeURIComponent("Listing an event on Bloom")}`
      : undefined,
};

// Back-office settings read from the environment, parsed once.
const list = (value: string | undefined) =>
  (value ?? "")
    .split(",")
    .map((v) => v.trim().toLowerCase())
    .filter(Boolean);

export const env = {
  /** Only Google accounts on these Workspace domains can sign in. Empty means nobody can. */
  allowedDomains: list(process.env.ALLOWED_EMAIL_DOMAINS),
  google:
    process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
      ? { clientId: process.env.GOOGLE_CLIENT_ID, clientSecret: process.env.GOOGLE_CLIENT_SECRET }
      : undefined,
  /** The public site, for "View on site" links. */
  siteUrl: (process.env.SITE_URL || "https://bloom.ng").replace(/\/$/, ""),
};

import { normalizeEmail } from "@bloom/core";

// Where providers reach Bloom support (CONTACT_EMAIL, e.g. info@bloom.ng), for
// closed and restricted accounts. Unset: the messages say "Bloom support".
export const CONTACT_EMAIL = normalizeEmail(process.env.CONTACT_EMAIL ?? "") ?? undefined;

// The public Bloom site (apps/web) is a separate app; links to it are absolute.
// PUBLIC_SITE_URL (also used for links in emails), else SITE_URL: both name
// the same site.
export const PUBLIC_SITE_URL = (process.env.PUBLIC_SITE_URL ?? process.env.SITE_URL ?? "https://bloom.ng").replace(
  /\/$/,
  "",
);

export function publicProfileUrl(slug: string): string {
  return `${PUBLIC_SITE_URL}/providers/${slug}`;
}

export function publicListingUrl(id: string): string {
  return `${PUBLIC_SITE_URL}/listings/${id}`;
}

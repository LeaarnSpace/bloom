// The public Bloom site (apps/web) is a separate app; links to it are absolute.
export const PUBLIC_SITE_URL = (process.env.PUBLIC_SITE_URL ?? "https://bloom.ng").replace(/\/$/, "");

export function publicProfileUrl(slug: string): string {
  return `${PUBLIC_SITE_URL}/providers/${slug}`;
}

export function publicListingUrl(id: string): string {
  return `${PUBLIC_SITE_URL}/listings/${id}`;
}

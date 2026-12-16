import type { Metadata } from "next";

// The preview chat apps and social sites show for a shared link: a large
// picture, then the page's own title and description (Next.js copies those in).
// Without a picture they blow up the small home-screen icon instead.

/** The picture's size: what WhatsApp, Facebook and X ask for. */
export const SHARE_IMAGE = { width: 1200, height: 630 } as const;

/** The site's public address, which previews' picture links start with (PUBLIC_SITE_URL, as in emails). */
export const siteOrigin = () => process.env.PUBLIC_SITE_URL || "https://bloom.ng";

/**
 * A page's preview tags. `url` is a 1200x630 JPEG on this site; `alt` says what
 * it shows. `title` is only for a title without the page's " · Bloom" ending.
 */
export const sharePreview = ({ url, alt, title }: { url: string; alt: string; title?: string }): Metadata => ({
  metadataBase: new URL(siteOrigin()),
  openGraph: {
    type: "website",
    siteName: "Bloom",
    locale: "en_NG",
    ...(title && { title }),
    images: [{ url, alt, ...SHARE_IMAGE, type: "image/jpeg" }],
  },
  twitter: { card: "summary_large_image" },
});

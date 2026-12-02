import { withBase } from "./paths";

// Ad addresses and what a page needs to show an ad, safe for the browser
// (loading the ad itself is in ads.ts, on the server).

/** What a page needs to show an ad. Nothing private (contact, notes) leaves the server. */
export interface ShownAd {
  id: string;
  altText: string;
  /** The full-width copy, plus every size for srcset. */
  imageSrc: string;
  imageSrcSet: string;
  /** Counts the click, then sends the visitor on. */
  href: string;
  /**
   * Bloom's own "Place your ad here" banner, shown when no ad is live: not a
   * paid ad, so no "Sponsored ad" label and no counting; it emails Bloom.
   */
  house?: boolean;
}

export const adPath = (id: string, rest: string) => withBase(`/sponsored/${encodeURIComponent(id)}/${rest}`);
export const adViewUrl = (id: string) => adPath(id, "view");

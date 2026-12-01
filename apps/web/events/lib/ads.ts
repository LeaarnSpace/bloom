import { cache } from "react";
import { AD_IMAGE_WIDTHS, adImageUrl, type AdImageWidth, type AdSlot, type LocalDate } from "@bloom/core";
import { adServices } from "@/events/services";
import { lagosToday } from "./listing";
import { withBase } from "./paths";

/** What a page needs to show an ad. Nothing private (contact, notes) leaves the server. */
export interface ShownAd {
  id: string;
  altText: string;
  /** The full-width copy, plus every size for srcset. */
  imageSrc: string;
  imageSrcSet: string;
  /** Counts the click, then sends the visitor on. */
  href: string;
}

const adPath = (id: string, rest: string) => withBase(`/sponsored/${encodeURIComponent(id)}/${rest}`);
export const adViewUrl = (id: string) => adPath(id, "view");

// Days since 1970, so ads take turns one day at a time and filtering
// never swaps the ad under the visitor.
const dayNumber = (date: LocalDate) => Math.floor(Date.parse(`${date}T00:00:00Z`) / 86_400_000);

/** The ad for a slot today, or null when none is live. One query, once per request. */
export const adFor = cache(async (slot: AdSlot, today: LocalDate = lagosToday()): Promise<ShownAd | null> => {
  // An ad is never worth breaking the page for.
  const live = await adServices()
    .ads.live(slot, today)
    .catch((error: unknown) => {
      console.error("Could not load ads", error);
      return [];
    });
  if (live.length === 0) return null;
  const ad = live[dayNumber(today) % live.length]!;
  const { publicFiles } = adServices();
  // From the CDN on our own domain when there is one, so the app carries no
  // picture traffic. Otherwise (local development) through this app.
  const src = (width: AdImageWidth) =>
    publicFiles
      ? adImageUrl(publicFiles, ad.imageKey, width)
      : `${adPath(ad.id, "image")}?w=${width}&v=${encodeURIComponent(ad.imageKey)}`;
  return {
    id: ad.id,
    altText: ad.altText,
    imageSrc: src(1764),
    imageSrcSet: AD_IMAGE_WIDTHS.map((w) => `${src(w)} ${w}w`).join(", "),
    href: adPath(ad.id, "click"),
  };
});

// Crawlers, link previews and test browsers don't count as views or clicks.
const BOTS = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|headless|lighthouse|prerender/i;

export function isCountable(request: Request): boolean {
  const agent = request.headers.get("user-agent") ?? "";
  const site = request.headers.get("sec-fetch-site");
  // Only from our own pages (browsers send this header; it can't be set by scripts).
  return !!agent && !BOTS.test(agent) && (site === null || site === "same-origin");
}

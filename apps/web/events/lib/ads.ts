import { unstable_cache } from "next/cache";
import { cache } from "react";
import { AD_IMAGE_WIDTHS, adImageUrl, type AdImageWidth, type AdSlot, type LocalDate } from "@bloom/core";
import { isBotUserAgent } from "@bloom/tracking";
import { adServices } from "@/events/services";
import { contactEmail } from "@/lib/contact";
import { adPath, type ShownAd } from "./ad-urls";
import { ADS_KEEP_SECONDS, ADS_TAG } from "./cache";
import { lagosToday } from "./listing";
import { withBase } from "./paths";

// Days since 1970, so ads take turns one day at a time and filtering
// never swaps the ad under the visitor.
const dayNumber = (date: LocalDate) => Math.floor(Date.parse(`${date}T00:00:00Z`) / 86_400_000);

/**
 * Whether an ad on a page someone still has open can still be seen, counted
 * and clicked through: approved ads, and paused ones too, since a pause is
 * only for now and the ad can be resumed. Pending, rejected and deleted ads
 * never are.
 */
export const isServableAd = (ad: { status: string } | null | undefined) =>
  ad?.status === "approved" || ad?.status === "paused";

/**
 * The ad for a slot today, or null when none is live. Cached across requests
 * (the pages built from it are static); the back office refreshes it after an
 * ad changes (app/api/revalidate), and a new day is a new entry.
 */
export const adFor = cache(async (slot: AdSlot, today: LocalDate = lagosToday()): Promise<ShownAd | null> =>
  // An ad is never worth breaking the page for (and a failure isn't cached).
  todaysAd(slot, today).catch((error: unknown) => {
    console.error("Could not load ads", error);
    return null;
  }),
);

const todaysAd = unstable_cache(
  async (slot: AdSlot, today: LocalDate): Promise<ShownAd | null> => {
    const live = await adServices().ads.live(slot, today);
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
  },
  ["ad-for-slot-v1"],
  { tags: [ADS_TAG], revalidate: ADS_KEEP_SECONDS },
);

// Crawlers, link previews and test browsers don't count as views or clicks.
export function isCountable(request: Request): boolean {
  const agent = request.headers.get("user-agent") ?? "";
  const site = request.headers.get("sec-fetch-site");
  // Only from our own pages (browsers send this header; it can't be set by scripts).
  return !!agent && !isBotUserAgent(agent) && (site === null || site === "same-origin");
}

// The empty ad slot's banner (Figma 1847:35911): "Place your ad here", which
// emails Bloom about advertising. Needs CONTACT_EMAIL; without it the slot
// stays empty as before.
export function houseAd(): ShownAd | null {
  const email = contactEmail();
  if (!email) return null;
  return {
    id: "house",
    house: true,
    altText: "Place your ad here. Email Bloom about advertising.",
    imageSrc: withBase("/place-your-ad-908.webp"),
    imageSrcSet: `${withBase("/place-your-ad-908.webp")} 908w, ${withBase("/place-your-ad-1816.webp")} 1816w`,
    href: `mailto:${email}?subject=${encodeURIComponent("Advertising on Bloom")}`,
  };
}

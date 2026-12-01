import { adViewUrl, type ShownAd } from "@/events/lib/ad-urls";
import { AdView } from "./AdView";
import { InfoIcon } from "./icons";
import s from "./SponsoredAd.module.css";

// Today's sponsored ad, right under the Spotlight cards, the same on both
// designs: a box the size of a clean event card (clean leads), the picture
// filling it, and always labelled "Sponsored ad". rel="sponsored" tells search
// engines it's a paid link.
export function SponsoredAd({ ad }: { ad: ShownAd }) {
  return (
    <aside className={s.frame} aria-label="Sponsored ad">
      <p className={s.label}>
        <InfoIcon className={s.icon} />
        Sponsored ad
      </p>
      <AdView viewUrl={adViewUrl(ad.id)} className={s.view}>
        <a href={ad.href} target="_blank" rel="sponsored noopener" className={s.link}>
          {/* Served from the database by our own route, so not next/image. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={ad.imageSrc}
            srcSet={ad.imageSrcSet}
            sizes="(min-width: 64em) 57rem, 100vw"
            alt={ad.altText}
            className={s.image}
          />
        </a>
      </AdView>
    </aside>
  );
}

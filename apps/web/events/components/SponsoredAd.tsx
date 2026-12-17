import { adViewUrl, type ShownAd } from "@/events/lib/ad-urls";
import { AdView } from "./AdView";
import { InfoIcon } from "@/site/components/icons";
import s from "./SponsoredAd.module.css";

// Today's sponsored ad, right under the Spotlight cards, the same on both
// designs: a box the size of a clean event card (clean leads), the picture
// filling it, and always labelled "Sponsored ad". rel="sponsored" tells search
// engines it's a paid link. With no ad live, Bloom's own "Place your ad here"
// banner (HouseAd) takes the spot.
export function SponsoredAd({ ad }: { ad: ShownAd }) {
  if (ad.house) return <HouseAd ad={ad} />;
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

// Bloom's own banner for the empty slot: not a paid ad, so no label and no
// counting. It wiggles on hover (and keyboard focus), and
// opens an email to Bloom about advertising.
function HouseAd({ ad }: { ad: ShownAd }) {
  return (
    <aside className={`${s.frame} ${s.house}`} aria-label="Advertise with Bloom">
      <a href={ad.href} className={s.link}>
        {/* A fixed picture in public/events, so not next/image. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={ad.imageSrc}
          srcSet={ad.imageSrcSet}
          sizes="(min-width: 64em) 57rem, 100vw"
          alt={ad.altText}
          className={`${s.image} ${s.houseImage}`}
        />
      </a>
    </aside>
  );
}

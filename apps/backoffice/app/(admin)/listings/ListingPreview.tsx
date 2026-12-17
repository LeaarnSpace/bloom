import { LISTING_FORMAT_LABELS, PRICE_BASIS_LABELS, categoryShortName, type Listing, type Provider } from "@bloom/core";
import { adminFileUrl } from "@/lib/files";
import { formatMoney } from "@/lib/format";
import { describeSchedule } from "@/lib/listing-labels";
import s from "./listing.module.css";

// Roughly the listing card parents will see (My listings frame), so the
// reviewer judges what will actually be published.
export function ListingPreview({ listing, provider }: { listing: Listing; provider?: Provider | null }) {
  const ages = listing.ageBands?.length ? `${listing.ageBands.map((b) => b.replace("-", "–")).join(", ")} years` : "—";
  // A linked image first, else the provider's upload through the admin file route.
  const cover = listing.imageUrl || (listing.cover && adminFileUrl(listing.cover, 640));
  return (
    <article className={s.preview} aria-label="Listing preview">
      {cover ? (
        // Plain <img>: cover URLs can be on any host, and this is an internal preview.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={cover} alt="" className={s.image} />
      ) : (
        <div className={s.noImage}>No cover image</div>
      )}
      <div className={s.previewBody}>
        <p className={s.category}>
          {categoryShortName(listing.category)}
          {listing.tags?.length ? ` · ${listing.tags.join(", ")}` : ""}
        </p>
        <h2 className={s.title}>{listing.title}</h2>
        <p className={s.meta}>
          {[listing.area, listing.city].filter(Boolean).join(", ")}
          {provider && ` · by ${provider.name}`}
        </p>
        <dl className={s.facts}>
          <div className={s.factWide}>
            <dt>Dates & schedule</dt>
            <dd>
              {listing.season ? `${listing.season} · ` : ""}
              {describeSchedule(listing.schedule)}
            </dd>
          </div>
          <div>
            <dt>Age range</dt>
            <dd>{ages}</dd>
          </div>
          <div>
            <dt>Format</dt>
            <dd>{listing.format ? LISTING_FORMAT_LABELS[listing.format] : "—"}</dd>
          </div>
        </dl>
        <p className={s.description}>{listing.description}</p>
        <p className={s.price}>
          {formatMoney(listing.price)}
          {listing.price && listing.priceBasis && (
            <span className={s.basis}> {PRICE_BASIS_LABELS[listing.priceBasis].toLowerCase()}</span>
          )}
        </p>
      </div>
    </article>
  );
}

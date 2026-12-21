import { LISTING_FORMAT_LABELS, PRICE_BASIS_LABELS, categoryShortName, type Listing, type Provider } from "@bloom/core";
import { adminFileUrl } from "@/lib/files";
import { formatMoney } from "@/lib/format";
import { describeSchedule } from "@/lib/listing-labels";
import s from "./listing.module.css";

// Roughly the listing card parents will see (My listings frame), so the
// reviewer judges what will actually be published.
export function ListingPreview({ listing, provider }: { listing: Listing; provider?: Provider | null }) {
  const ages = listing.ageBands?.length ? `${listing.ageBands.map((b) => b.replace("-", "–")).join(", ")} years` : "—";
  // A linked image first, else the provider's uploads through the admin file route.
  const cover = listing.imageUrl || (listing.cover && adminFileUrl(listing.cover, 732));
  const photos = listing.photos ?? [];
  return (
    <article className={s.preview} aria-label="Listing preview">
      {/* Plain <img>: picture URLs can be on any host, and this is an internal preview. */}
      {cover ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={cover} alt="Cover photo" className={s.image} />
      ) : (
        <div className={s.noImage}>No cover photo</div>
      )}
      <div className={s.previewBody}>
        {photos.length > 0 && (
          <ul className={s.photos} aria-label="More photos">
            {photos.map((p, i) => (
              <li key={p.key}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={adminFileUrl(p, 320)} alt={`Photo ${i + 1}`} className={s.photo} />
              </li>
            ))}
          </ul>
        )}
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

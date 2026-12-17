import type { CSSProperties, ReactNode } from "react";
import { ratingText, reviewCount } from "@/activities/lib/card";
import { siteUrl } from "@/site/lib/site";
import type { ProviderSummary } from "@/activities/lib/detail";
import { DETAIL_COPY } from "@/activities/lib/detail-copy";

// What an activity's and a provider's pages show in both designs. Each design
// wraps these with its own look (classes and icons), as SimilarSection does.

/** "★ 4.8 (12 reviews)", or "No reviews yet" (unstyled). */
export function Rating({ rating, className }: { rating?: ProviderSummary["rating"]; className?: string }) {
  return (
    <span className={rating && className}>
      {rating && "★ "}
      {ratingText({ rating })}
    </span>
  );
}

/** The reviews' score: "4.8", five stars coloured as far as it, and "24 reviews". */
export function RatingScore({
  rating,
  classes,
}: {
  rating: NonNullable<ProviderSummary["rating"]>;
  classes: { root?: string; average?: string; stars?: string; count?: string };
}) {
  const average = rating.average.toFixed(1);
  return (
    <p className={classes.root}>
      <span className={classes.average}>{average}</span>
      <span>
        <span
          className={classes.stars}
          style={{ "--stars": `${rating.average * 20}%` } as CSSProperties}
          role="img"
          aria-label={`${average} out of 5`}
        >
          ★★★★★
        </span>
        <span className={classes.count}>{reviewCount(rating.count)}</span>
      </span>
    </p>
  );
}

/** Where it is, after a pin. */
export const Place = ({ children, icon, className }: { children: string; icon: ReactNode; className?: string }) => (
  <span className={className}>
    {icon}
    {children}
  </span>
);

/** The provider's logo, or their initials. */
export function ProviderLogo({ provider, className }: { provider: ProviderSummary; className?: string }) {
  return (
    <span className={className} aria-hidden>
      {provider.logo ? (
        // Logos come from the CDN already sized, so no next/image.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={provider.logo.src} srcSet={provider.logo.srcSet} sizes="7.5rem" alt="" />
      ) : (
        provider.initials
      )}
    </span>
  );
}

/** "Something not right…? Report a concern": an email to Bloom, when there's an address for it. */
export function Report({
  question,
  about,
  icon,
  classes,
}: {
  question: string;
  about: string;
  icon: ReactNode;
  classes: { root?: string; link?: string };
}) {
  const href = siteUrl.report(about);
  if (!href) return null;
  return (
    <p className={classes.root}>
      {icon}
      <span>{question}</span>
      <a href={href} className={classes.link}>
        {DETAIL_COPY.report}
      </a>
    </p>
  );
}

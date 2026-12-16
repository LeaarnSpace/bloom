import type { CategorySlug } from "@bloom/core";
import { cx } from "@/events/lib/cx";
import type { Picture } from "@/activities/lib/pictures";
import s from "./activity-picture.module.css";

/**
 * An activity's cover filling its box (the box sets the size and is
 * position: relative), or its category's illustration without one.
 */
export function ActivityPicture({
  activity,
  sizes,
  eager = false,
  className,
}: {
  activity: { picture?: Picture; category: CategorySlug };
  /** How wide it's shown, for picking a size ("(max-width: 48em) 100vw, 25rem"). */
  sizes: string;
  /** Above the fold: don't wait for scrolling. */
  eager?: boolean;
  className?: string;
}) {
  const { src, srcSet } = activity.picture ?? { src: `/activities-art/${activity.category}.webp` };
  return (
    // Covers come from the CDN already sized, so no next/image.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      srcSet={srcSet}
      sizes={srcSet && sizes}
      alt=""
      loading={eager ? undefined : "lazy"}
      className={cx(s.picture, className)}
    />
  );
}

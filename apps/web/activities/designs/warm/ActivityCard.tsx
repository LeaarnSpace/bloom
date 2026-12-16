import Link from "next/link";
import { trackAttrs } from "@bloom/tracking";
import { ActivityPicture } from "@/activities/components/ActivityPicture";
import { ShareActivity } from "@/activities/components/ShareActivity";
import { ratingText, type ActivityCard as Card } from "@/activities/lib/card";
import { basisText } from "@/activities/lib/detail-copy";
import { activityHref } from "@/activities/lib/paths";
import { SaveButton } from "@/events/components/SaveButton";
import { BookmarkIcon, PinIcon, ShareIcon } from "@/events/designs/warm/icons";
import s from "./card.module.css";

/**
 * "Card" (Figma 703:15813): the picture on the left and everything else beside
 * it. `tall` stacks them, as in "Related activities" (826:23428).
 */
export function ActivityCard({ activity: a, tall = false }: { activity: Card; tall?: boolean }) {
  const titleId = `activity-${a.id}`;
  return (
    <article className={s.card} data-tall={tall || undefined} aria-labelledby={titleId}>
      <div className={s.thumb}>
        <ActivityPicture
          activity={a}
          sizes={`(max-width: 47.9375em) 6.25rem, ${tall ? "(min-width: 64em) 26rem, " : ""}13rem`}
        />
      </div>
      <div className={s.head}>
        <p className={s.eyebrow}>{a.eyebrow}</p>
        <h3 id={titleId} className={s.title}>
          <Link
            href={activityHref(a)}
            prefetch={false}
            className={s.titleLink}
            {...trackAttrs("listing_click", { listingId: a.id })}
          >
            {a.title}
          </Link>
        </h3>
        <p className={s.meta}>
          <span>{a.provider.name}</span>
          <span className={s.place}>
            <PinIcon />
            {a.place}
          </span>
          <span className={a.rating && s.rating}>
            {a.rating && "★ "}
            {ratingText(a)}
          </span>
        </p>
      </div>
      <div className={s.icons}>
        <ShareActivity activity={a} className={s.icon}>
          <ShareIcon />
        </ShareActivity>
        <SaveButton id={a.id} title={a.title} className={s.icon}>
          <BookmarkIcon />
        </SaveButton>
      </div>
      <dl className={s.facts}>
        <Fact label="Dates & schedule" value={a.dates} wide />
        <Fact label="Age range" value={a.ages} />
        <Fact label="Format" value={a.formatLabel} />
      </dl>
      <div className={s.foot}>
        <div className={s.cost}>
          {a.when && <p className={s.when}>{a.when}</p>}
          <p className={a.price === undefined ? s.onRequest : s.price}>
            {a.priceLabel} <span className={s.basis}>{basisText(a)}</span>
          </p>
        </div>
        {/* The whole card is the link; this only says so. */}
        <span className={s.view} aria-hidden>
          View details&nbsp; →
        </span>
      </div>
    </article>
  );
}

function Fact({ label, value, wide }: { label: string; value: string; wide?: boolean }) {
  if (!value) return null;
  return (
    <div className={s.fact} data-wide={wide || undefined}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

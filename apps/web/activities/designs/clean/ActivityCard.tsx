import Link from "next/link";
import { trackAttrs } from "@bloom/tracking";
import { ActivityPicture } from "@/activities/components/ActivityPicture";
import { ShareActivity } from "@/activities/components/ShareActivity";
import { ratingText, type ActivityCard as Activity } from "@/activities/lib/card";
import { basisText } from "@/activities/lib/detail-copy";
import { activityHref } from "@/activities/lib/paths";
import { BookmarkIcon, PinIcon, ShareIcon } from "@/events/components/icons";
import { SaveButton } from "@/events/components/SaveButton";
import t from "@/events/designs/clean/tokens.module.css";
import s from "./card.module.css";

// "Activity card" (424:80), 397 × 457. On phones the same parts are laid out
// like the What's on cards: a small picture beside the title.
export function ActivityCard({ activity: a }: { activity: Activity }) {
  const href = activityHref(a);
  const titleId = `activity-${a.id}`;
  return (
    <article className={s.card} aria-labelledby={titleId}>
      <div className={s.art}>
        <ActivityPicture activity={a} sizes="(max-width: 47.9375em) 6.25rem, (max-width: 63.9375em) 50vw, 25rem" />
      </div>
      <div className={s.body}>
        <p className={s.eyebrow}>{a.eyebrow}</p>
        <h3 id={titleId} className={s.title}>
          <Link
            href={href}
            prefetch={false}
            className={s.titleLink}
            {...trackAttrs("listing_click", { listingId: a.id })}
          >
            {a.title}
          </Link>
        </h3>
        <p className={s.meta}>
          <span className={s.place}>
            <PinIcon />
            {a.place}
          </span>
          <span className={a.rating ? s.rating : undefined}>
            {a.rating && "★ "}
            {ratingText(a)}
          </span>
        </p>
        <dl className={s.facts}>
          <Fact label="DATES & SCHEDULE" wide>
            {a.dates}
          </Fact>
          <Fact label="AGE RANGE">{a.ages}</Fact>
          <Fact label="FORMAT">{a.formatLabel}</Fact>
        </dl>
        <div className={s.footer}>
          <div className={s.cost}>
            <p className={s.when}>{a.when}</p>
            <p className={a.price === undefined ? s.onRequest : s.price}>
              {a.priceLabel} <span className={s.unit}>{basisText(a)}</span>
            </p>
          </div>
          {/* The title is the link; this only shows that the card opens. */}
          <span className={s.view} aria-hidden>
            View details&nbsp;&nbsp;→
          </span>
        </div>
      </div>
      <div className={s.actions}>
        <ShareActivity activity={a} className={`${t.iconButton}`}>
          <ShareIcon />
        </ShareActivity>
        <SaveButton id={a.id} title={a.title} className={`${t.iconButton}`}>
          <BookmarkIcon />
        </SaveButton>
      </div>
    </article>
  );
}

function Fact({ label, wide, children }: { label: string; wide?: boolean; children: string }) {
  if (!children) return null;
  return (
    <div className={wide ? `${s.fact} ${s.wide}` : s.fact}>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

/** Cards three, two or one to a row. */
export function ActivityGrid({ activities }: { activities: Activity[] }) {
  return (
    <ul className={s.grid}>
      {activities.map((a) => (
        <li key={a.id}>
          <ActivityCard activity={a} />
        </li>
      ))}
    </ul>
  );
}

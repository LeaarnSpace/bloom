import type { ReactNode } from "react";
import s from "./ActivityCard.module.css";

export interface ActivityCardProps {
  image: string;
  // "Physical & Athletic · Swimming"
  eyebrow: string;
  title: string;
  place: string;
  // "★ 4.8  ·  24 reviews", "No reviews yet", "New listing"
  rating: string;
  dates: string;
  ages: string;
  format: string;
  // "Mon–Fri, 9–11am"
  when: string;
  price: string;
  // "programme" → "/ programme"
  basis?: string;
  // Footer link; without it "View details →" is shown as plain text (previews).
  href?: string;
  // Floating control on the artwork (share button on published listings).
  overlay?: ReactNode;
  headingLevel?: "h2" | "h3";
}

// Figma "Activity card" (424:80, used on 439:9776 and the listing previews).
// Missing values show "—", as in the drafts drawn in 439:9854.
export function ActivityCard({
  image,
  eyebrow,
  title,
  place,
  rating,
  dates,
  ages,
  format,
  when,
  price,
  basis,
  href,
  overlay,
  headingLevel: H = "h2",
}: ActivityCardProps) {
  return (
    <article className={s.card}>
      <div className={s.art}>
        {/* Plain img: covers are served by each app, and app-ui stays framework-light. */}
        <img src={image} alt="" className={s.img} />
        {overlay && <div className={s.overlay}>{overlay}</div>}
      </div>
      <div className={s.details}>
        <p className={s.eyebrow}>{eyebrow || "—"}</p>
        <H className={s.title}>{title || "Untitled listing"}</H>
        <div className={s.row}>
          <span className={s.place}>⌖&nbsp;&nbsp;{place || "—"}</span>
          <span className={s.rating}>{rating}</span>
        </div>
        <hr className={s.rule} />
        <p className={s.label}>DATES &amp; SCHEDULE</p>
        <p className={s.dates}>{dates || "—"}</p>
        <hr className={s.rule} />
        <dl className={s.meta}>
          <div>
            <dt className={s.label}>AGE RANGE</dt>
            <dd className={s.metaValue}>{ages || "—"}</dd>
          </div>
          <div>
            <dt className={s.label}>FORMAT</dt>
            <dd className={s.metaValue}>{format || "—"}</dd>
          </div>
        </dl>
        <hr className={s.rule} />
        <div className={s.footer}>
          <div className={s.priceBlock}>
            <span className={s.when}>{when || "—"}</span>
            <span className={s.priceRow}>
              <span className={s.price}>{price || "—"}</span>
              {basis && <span className={s.basis}>/ {basis}</span>}
            </span>
          </div>
          {href ? (
            <a href={href} className={s.link}>
              View details<span className="visually-hidden"> of {title}</span>
              <span aria-hidden="true">&nbsp;&nbsp;→</span>
            </a>
          ) : (
            <span className={s.link} aria-hidden="true">
              View details&nbsp;&nbsp;→
            </span>
          )}
        </div>
      </div>
    </article>
  );
}

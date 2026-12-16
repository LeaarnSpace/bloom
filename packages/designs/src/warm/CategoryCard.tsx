import { type CategoryCopy, comingSoonHover, exploreLabel, openHover } from "../shared/content";
import { hoverGroup } from "../shared/hover-group";
import { CardLink } from "../shared/card-link";
import { reveal } from "../shared/motion";
import { ArrowUpRight } from "./icons";
import s from "./styles.module.css";

export type CardIcon = { src: string };

const cx = (...classes: (string | false | undefined)[]) => classes.filter(Boolean).join(" ");

// Figma: "Category" component (310 x 250; 300 tall in the special-needs panel).
// Hover follows Figma's "Coming soon animation" (set 1926:33315): the yellow dot
// behind the arrow spreads over the card, the content fades out and the hover
// label fades in at the bottom, with a hard offset shadow (neo press idea).
// A tap does the same on touch screens (TapHover).
export function CategoryCard({
  category,
  icon,
  tall,
  href,
  hoverLabel = (href ? openHover : comingSoonHover).explore,
}: {
  category: CategoryCopy;
  icon: CardIcon;
  tall?: boolean;
  /** The category's activities; the whole card links there. */
  href?: string;
  hoverLabel?: string;
}) {
  return (
    <article {...reveal("rise", cx(s.card, tall && s.cardTall))} {...hoverGroup}>
      <span className={s.cardDot} aria-hidden="true" />
      <span className={cx(s.arrowPill, s.cardContent)}>
        <ArrowUpRight />
      </span>
      <div className={cx(s.cardCopy, s.cardContent)}>
        <h3 className={s.cardTitle}>{category.title}</h3>
        <p className={s.cardText}>{category.examples}</p>
      </div>
      <div className={cx(s.cardFoot, s.cardContent)}>
        <img className={s.cardIcon} src={icon.src} width={50} height={50} alt="" />
        {/* Clean's words: "Explore →", which hover turns into "Coming soon". */}
        <span className={s.cardExplore}>{exploreLabel}</span>
      </div>
      {hoverLabel && (
        <p className={s.cardHoverLabel} aria-hidden="true">
          {hoverLabel}
        </p>
      )}
      {href && <CardLink href={href} label={category.title} />}
    </article>
  );
}

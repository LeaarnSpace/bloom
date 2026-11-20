import type { CSSProperties } from "react";
import { type CardHoverCopy, type CategoryCopy, comingSoonHover } from "../shared/content";
import { CursorGlow } from "../shared/cursor-glow";
import { MorphText } from "../shared/morph-text";
import { reveal } from "../shared/motion";
import { TiltCard } from "../shared/tilt-card";
import s from "./styles.module.css";

const EXPLORE = "Explore  →";

// Figma: "Programme category" card (292 x 198). "Explore →" is plain text until
// category pages exist. On hover (user request, 2026-11-19) the card leans
// towards the mouse, a soft light follows it, the shadow deepens and the text
// morphs into `hover`: for now "Coming soon", at the bottom where "Explore" was,
// in the title's type. The card fades to `hoverColor` (Figma "Hover V1"–"V8").
export function CategoryCard({
  category,
  title = category.title,
  hover = comingSoonHover,
  hoverColor,
}: {
  category: CategoryCopy;
  title?: string;
  hover?: CardHoverCopy;
  /** Background on hover; the card stays white without it. */
  hoverColor?: string;
}) {
  const motion = reveal("rise", s.cardScene);
  const style = hoverColor ? ({ ...motion.style, "--card-hover": hoverColor } as CSSProperties) : motion.style;
  return (
    <TiltCard {...motion} style={style} faceClassName={s.card}>
      <CursorGlow />
      <span className={s.accent} />
      <div className={s.cardCopy}>
        <h3 className={s.cardTitle}>
          <MorphText to={hover.title}>{title}</MorphText>
        </h3>
        <p className={s.cardText}>
          <MorphText to={hover.examples}>{category.examples}</MorphText>
        </p>
      </div>
      <p className={s.explore}>
        <MorphText to={hover.explore} toClassName={s.exploreHover} anchor="bottom">
          {EXPLORE}
        </MorphText>
      </p>
    </TiltCard>
  );
}

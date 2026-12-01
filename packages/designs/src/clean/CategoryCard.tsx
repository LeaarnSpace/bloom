import type { CSSProperties } from "react";
import { type CardHoverCopy, type CategoryCopy, comingSoonHover } from "../shared/content";
import { CursorGlow } from "../shared/cursor-glow";
import { MorphText } from "../shared/morph-text";
import { reveal } from "../shared/motion";
import { TiltCard } from "../shared/tilt-card";
import type { CardArt } from "./art";
import s from "./styles.module.css";

const EXPLORE = "Explore  →";

// Figma: "Programme category" card (292 x 395), its illustration in a 160px
// band at the top. "Explore →" is plain text until category pages exist. On
// hover (the "Sleepy Kitty Cards" reference) the card leans towards the mouse,
// a soft light follows it, the shadow deepens, the illustration comes to life
// (the ball hits the racket, a chess piece moves: art/*.module.css) and the
// text morphs into `hover`: for now "Coming soon", at the bottom where
// "Explore" was, in the title's type. The card fades to a colour that suits
// its illustration (art/index.ts), else `hoverColor`.
export function CategoryCard({
  category,
  title = category.title,
  hover = comingSoonHover,
  art,
  hoverColor,
}: {
  category: CategoryCopy;
  title?: string;
  hover?: CardHoverCopy;
  /** The illustration at the top (decorative). */
  art?: CardArt;
  /** Background on hover; the card stays white without it. */
  hoverColor?: string;
}) {
  const motion = reveal("rise", s.cardScene);
  const background = art?.hover ?? hoverColor;
  const style = background ? ({ ...motion.style, "--card-hover": background } as CSSProperties) : motion.style;
  return (
    <TiltCard {...motion} style={style} faceClassName={s.card}>
      <CursorGlow />
      {art && (
        // Drawn inline (Bloom's own artwork from Figma) so its parts can move.
        <span
          className={[s.art, art.motion].filter(Boolean).join(" ")}
          aria-hidden="true"
          dangerouslySetInnerHTML={{ __html: art.markup }}
        />
      )}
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

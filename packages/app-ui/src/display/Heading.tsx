import type { ReactNode } from "react";
import s from "./Display.module.css";

// 10px bold blue uppercase label over headings ("PROVIDER ONBOARDING").
export function Eyebrow({ children, tone = "link" }: { children: ReactNode; tone?: "link" | "muted" }) {
  return <p className={`${s.eyebrow} ${tone === "muted" ? s.eyebrowMuted : ""}`}>{children}</p>;
}

// Light display headings: "hero" 68/72 (auth), "page" 56/60 (onboarding,
// dashboard), "section" 40/44 (results, sub pages).
export function PageTitle({
  children,
  size = "page",
  as: Tag = "h1",
}: {
  children: ReactNode;
  size?: "hero" | "page" | "section";
  as?: "h1" | "h2";
}) {
  return <Tag className={`${s.title} ${s[`title_${size}`]}`}>{children}</Tag>;
}

export function Lead({ children }: { children: ReactNode }) {
  return <p className={s.lead}>{children}</p>;
}

// Eyebrow + title + lead stack, with an optional row of extras beside the
// eyebrow (pills) and on the right (filters, actions).
export function PageIntro({
  eyebrow,
  eyebrowExtra,
  title,
  titleSize,
  lead,
  aside,
}: {
  eyebrow?: ReactNode;
  eyebrowExtra?: ReactNode;
  title: ReactNode;
  titleSize?: "hero" | "page" | "section";
  lead?: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <div className={s.intro}>
      <div className={s.introText}>
        {(eyebrow || eyebrowExtra) && (
          <div className={s.introEyebrow}>
            {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
            {eyebrowExtra}
          </div>
        )}
        <PageTitle size={titleSize}>{title}</PageTitle>
        {lead && <Lead>{lead}</Lead>}
      </div>
      {aside && <div className={s.introAside}>{aside}</div>}
    </div>
  );
}

// Card heading pair: blue eyebrow over a 24px medium title (dashboard tiles).
// "sm" is the 20px title on the locked tiles (916:25).
export function CardHeading({
  eyebrow,
  title,
  as: Tag = "h2",
  size = "md",
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  as?: "h2" | "h3";
  size?: "md" | "sm";
}) {
  return (
    <div className={`${s.cardHeading} ${size === "sm" ? s.cardHeadingSm : ""}`}>
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <Tag className={s.cardTitle}>{title}</Tag>
    </div>
  );
}

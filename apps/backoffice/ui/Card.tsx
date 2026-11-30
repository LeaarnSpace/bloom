import type { ReactNode } from "react";
import s from "./Card.module.css";

export function Card({
  children,
  compact,
  as: Tag = "section",
  className,
  ...aria
}: {
  children: ReactNode;
  compact?: boolean;
  as?: "section" | "div" | "article" | "aside";
  className?: string;
  "aria-labelledby"?: string;
}) {
  return (
    <Tag className={[s.card, compact && s.compact, className].filter(Boolean).join(" ")} {...aria}>
      {children}
    </Tag>
  );
}

// Eyebrow + title row used at the top of most cards; `id` lets the card be
// labelled by its title.
export function CardHeader({
  eyebrow,
  title,
  id,
  actions,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  id?: string;
  actions?: ReactNode;
}) {
  return (
    <div className={s.header}>
      <div>
        {eyebrow && <p className={s.eyebrow}>{eyebrow}</p>}
        <h2 id={id} className={s.title}>
          {title}
        </h2>
      </div>
      {actions}
    </div>
  );
}

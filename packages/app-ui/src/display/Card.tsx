import type { ElementType, ReactNode } from "react";
import { cx } from "@bloom/core";
import s from "./Display.module.css";

// White bordered surface. "form" is the onboarding/listing form card (radius
// 10, padding 32, gap 22); "panel" the dashboard tiles (radius 6, padding 28);
// "side" the guidance cards beside forms (padding 24, gap 14). "content" and
// "compact" are the back office's plain cards (padding 24 / 16, normal flow).
export type CardVariant = "form" | "panel" | "side" | "content" | "compact";

export function Card({
  variant = "panel",
  as: Tag = "div",
  className,
  children,
  ...rest
}: {
  variant?: CardVariant;
  as?: ElementType;
  className?: string;
  children: ReactNode;
} & Record<string, unknown>) {
  return (
    <Tag className={cx(s.card, s[`card_${variant}`], className)} {...rest}>
      {children}
    </Tag>
  );
}

// Guidance card: small heading over a bulleted list (Figma "Side card").
export function SideCard({ title, items, children }: { title: string; items?: ReactNode[]; children?: ReactNode }) {
  return (
    <Card variant="side" as="aside">
      <h2 className={s.sideTitle}>{title}</h2>
      {items && <BulletList items={items} />}
      {children}
    </Card>
  );
}

export function BulletList({ items, size = "sm" }: { items: ReactNode[]; size?: "sm" | "md" }) {
  return (
    <ul className={`${s.bullets} ${size === "md" ? s.bulletsMd : ""}`}>
      {items.map((item, i) => (
        <li key={i}>
          <span className={s.bullet} aria-hidden="true">
            ●
          </span>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

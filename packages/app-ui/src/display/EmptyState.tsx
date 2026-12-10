import type { ReactNode } from "react";
import s from "./Display.module.css";

// Not drawn in Figma: a quiet bordered box in the same language as the cards.
// "compact" is the back office's smaller white version.
export function EmptyState({
  title,
  children,
  action,
  density = "regular",
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  density?: "regular" | "compact";
}) {
  return (
    <div className={density === "compact" ? `${s.empty} ${s.emptyCompact}` : s.empty}>
      <p className={s.emptyTitle}>{title}</p>
      {children && <p className={s.emptyBody}>{children}</p>}
      {action}
    </div>
  );
}

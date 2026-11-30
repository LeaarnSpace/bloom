import type { ReactNode } from "react";
import s from "./Display.module.css";

// Not drawn in Figma: a quiet bordered box in the same language as the cards.
export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className={s.empty}>
      <p className={s.emptyTitle}>{title}</p>
      {children && <p className={s.emptyBody}>{children}</p>}
      {action}
    </div>
  );
}

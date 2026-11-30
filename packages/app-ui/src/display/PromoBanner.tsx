import type { ReactNode } from "react";
import s from "./Display.module.css";

// Figma "Upgrade banner" (851:17203) / "Pro prompt" (913:540): lilac panel with
// a title, one line of copy and an action on the right.
export function PromoBanner({
  title,
  children,
  action,
}: {
  title: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className={s.promo}>
      <div className={s.promoText}>
        <p className={s.promoTitle}>{title}</p>
        {children && <p className={s.promoBody}>{children}</p>}
      </div>
      {action && <div className={s.promoAction}>{action}</div>}
    </div>
  );
}

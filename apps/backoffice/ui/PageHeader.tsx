import type { ReactNode } from "react";
import s from "./PageHeader.module.css";

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  children,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  // Rendered under the title row, e.g. filter tabs or stat cards.
  children?: ReactNode;
}) {
  return (
    <div className={s.band}>
      <div className={s.inner}>
        <div className={s.top}>
          <div>
            {eyebrow && <div className={s.eyebrow}>{eyebrow}</div>}
            <h1 className={s.title}>{title}</h1>
            {description && <p className={s.description}>{description}</p>}
          </div>
          {actions && <div className={s.actions}>{actions}</div>}
        </div>
        {children}
      </div>
    </div>
  );
}

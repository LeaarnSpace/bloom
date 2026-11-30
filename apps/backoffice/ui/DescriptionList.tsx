import type { ReactNode } from "react";
import s from "./DescriptionList.module.css";

export interface Description {
  term: string;
  detail: ReactNode;
  // Spans the full width (long text such as a description).
  full?: boolean;
}

export function DescriptionList({ items }: { items: Description[] }) {
  return (
    <dl className={s.list}>
      {items.map((item) => (
        <div key={item.term} className={item.full ? s.full : undefined}>
          <dt className={s.term}>{item.term}</dt>
          <dd>{item.detail}</dd>
        </div>
      ))}
    </dl>
  );
}

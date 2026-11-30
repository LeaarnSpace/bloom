import type { ReactNode } from "react";
import s from "./PageBody.module.css";

export function PageBody({ children }: { children: ReactNode }) {
  return <div className={s.body}>{children}</div>;
}

export function SplitLayout({ main, side }: { main: ReactNode; side: ReactNode }) {
  return (
    <div className={s.split}>
      <div className={s.stack}>{main}</div>
      <div className={s.stack}>{side}</div>
    </div>
  );
}

export function Stack({ children }: { children: ReactNode }) {
  return <div className={s.stack}>{children}</div>;
}

import type { ReactNode } from "react";
import { Icon } from "../icons/Icon";
import s from "./Feedback.module.css";

// Figma error box (754:13021): red tint, alert icon, title and body. "info" is
// the light-blue banner from the editing frames (1209:2); "success" the green
// confirmation tint. Errors use role="alert" so they are announced.
export function Alert({
  tone = "error",
  title,
  children,
}: {
  tone?: "error" | "info" | "success";
  title?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className={`${s.alert} ${s[tone]}`} role={tone === "error" ? "alert" : "status"}>
      {tone === "error" && <Icon name="alert" className={s.icon} />}
      <div className={s.text}>
        {title && <p className={s.title}>{title}</p>}
        {children && <div className={s.body}>{children}</div>}
      </div>
    </div>
  );
}

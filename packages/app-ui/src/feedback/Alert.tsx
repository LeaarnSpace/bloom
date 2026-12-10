import type { ReactNode } from "react";
import { Icon } from "../icons/Icon";
import s from "./Feedback.module.css";

// Figma error box (754:13021): red tint, alert icon, title and body. "info" is
// the light-blue banner from the editing frames (1209:2); "success" the green
// confirmation tint. Errors use role="alert" so they are announced. The "bar"
// variant (back office) is a hairline box with a coloured left edge, no icon,
// and text at the surrounding size.
export function Alert({
  tone = "error",
  variant = "box",
  title,
  children,
}: {
  tone?: "error" | "info" | "success";
  variant?: "box" | "bar";
  title?: ReactNode;
  children?: ReactNode;
}) {
  const bar = variant === "bar";
  return (
    <div
      className={[s.alert, s[tone], bar && s.bar].filter(Boolean).join(" ")}
      role={tone === "error" ? "alert" : "status"}
    >
      {tone === "error" && !bar && <Icon name="alert" className={s.icon} />}
      <div className={s.text}>
        {title && <p className={s.title}>{title}</p>}
        {children && <div className={s.body}>{children}</div>}
      </div>
    </div>
  );
}

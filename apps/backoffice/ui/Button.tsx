import Link from "next/link";
import type { ComponentProps } from "react";
import s from "./Button.module.css";

export type ButtonVariant = "primary" | "secondary" | "danger" | "link";
export type ButtonSize = "md" | "sm";

interface Look {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

function classes({ variant = "primary", size = "md" }: Look, extra?: string) {
  return [s.button, s[variant], size === "sm" && s.sm, extra].filter(Boolean).join(" ");
}

// React 19 passes `ref` through as a prop.
export function Button({ variant, size, className, type = "button", ...props }: Look & ComponentProps<"button">) {
  return <button type={type} className={classes({ variant, size }, className)} {...props} />;
}

export function ButtonLink({ variant, size, className, ...props }: Look & ComponentProps<typeof Link>) {
  return <Link className={classes({ variant, size }, className)} {...props} />;
}

import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import s from "./Button.module.css";

// Figma "Button" (primary, 1206:33856 hover fill) and "Button / Secondary".
export type ButtonVariant = "primary" | "secondary" | "danger";
export type ButtonSize = "md" | "sm";

export interface ButtonStyleProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  // Stretches to the container width (auth cards).
  block?: boolean;
}

export function buttonClass({ variant = "primary", size = "md", block }: ButtonStyleProps, extra?: string): string {
  return [s.button, s[variant], s[size], block && s.block, extra].filter(Boolean).join(" ");
}

function Label({ children }: { children: ReactNode }) {
  // The label sits above the hover fill so it never moves or changes colour.
  return <span className={s.label}>{children}</span>;
}

// ComponentProps includes `ref` (React 19 passes refs as props).
export type ButtonProps = ComponentProps<"button"> & ButtonStyleProps;

export function Button({ variant, size, block, className, children, type = "button", ...rest }: ButtonProps) {
  return (
    <button type={type} className={buttonClass({ variant, size, block }, className)} {...rest}>
      <Label>{children}</Label>
    </button>
  );
}

export type ButtonLinkProps = ComponentProps<typeof Link> & ButtonStyleProps;

export function ButtonLink({ variant, size, block, className, children, ...rest }: ButtonLinkProps) {
  return (
    <Link className={buttonClass({ variant, size, block }, className)} {...rest}>
      <Label>{children}</Label>
    </Link>
  );
}

import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import s from "./Button.module.css";

// Figma "Button" (primary, 1206:33856 hover fill) and "Button / Secondary".
// "danger-outline" is a red outline on white; "link" a text link that acts.
export type ButtonVariant = "primary" | "secondary" | "danger" | "danger-outline" | "link";
export type ButtonSize = "md" | "sm";
// "compact": the back office's denser buttons (40px, 32px small; medium weight; plain hover).
export type ButtonDensity = "regular" | "compact";

export interface ButtonStyleProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  density?: ButtonDensity;
  // Stretches to the container width (auth cards).
  block?: boolean;
}

export function buttonClass(
  { variant = "primary", size = "md", density = "regular", block }: ButtonStyleProps,
  extra?: string,
): string {
  return [s.button, s[variant], s[size], density === "compact" && s.compact, block && s.block, extra]
    .filter(Boolean)
    .join(" ");
}

function Label({ children }: { children: ReactNode }) {
  // The label sits above the hover fill so it never moves or changes colour.
  return <span className={s.label}>{children}</span>;
}

// ComponentProps includes `ref` (React 19 passes refs as props).
export type ButtonProps = ComponentProps<"button"> & ButtonStyleProps;

export function Button({ variant, size, density, block, className, children, type = "button", ...rest }: ButtonProps) {
  return (
    <button type={type} className={buttonClass({ variant, size, density, block }, className)} {...rest}>
      <Label>{children}</Label>
    </button>
  );
}

export type ButtonLinkProps = ComponentProps<typeof Link> & ButtonStyleProps;

export function ButtonLink({ variant, size, density, block, className, children, ...rest }: ButtonLinkProps) {
  return (
    <Link className={buttonClass({ variant, size, density, block }, className)} {...rest}>
      <Label>{children}</Label>
    </Link>
  );
}

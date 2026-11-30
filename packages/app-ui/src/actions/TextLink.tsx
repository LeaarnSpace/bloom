import Link from "next/link";
import type { ButtonHTMLAttributes, ComponentProps, ReactNode } from "react";
import s from "./TextLink.module.css";

// The blue text actions drawn across the frames: "Edit  →", "←  Back",
// "View details  →". Arrows are decorative; the words carry the meaning.
export interface TextLinkStyle {
  size?: "xs" | "sm" | "md";
  weight?: "semibold" | "bold";
  arrow?: "forward" | "back";
  tone?: "link" | "danger";
}

function classes({ size = "sm", weight = "semibold", tone = "link" }: TextLinkStyle, extra?: string) {
  return [s.link, s[size], s[weight], s[tone], extra].filter(Boolean).join(" ");
}

function Content({ arrow, children }: { arrow?: TextLinkStyle["arrow"]; children: ReactNode }) {
  return (
    <>
      {arrow === "back" && <span aria-hidden="true">←&nbsp;&nbsp;</span>}
      <span className={s.text}>{children}</span>
      {arrow === "forward" && <span aria-hidden="true">&nbsp;&nbsp;→</span>}
    </>
  );
}

export function TextLink({
  size,
  weight,
  arrow,
  tone,
  className,
  children,
  ...rest
}: ComponentProps<typeof Link> & TextLinkStyle) {
  return (
    <Link className={classes({ size, weight, tone }, className)} {...rest}>
      <Content arrow={arrow}>{children}</Content>
    </Link>
  );
}

// Same look, for actions that submit a form (Pause, Remove, Log out...).
export function TextButton({
  size,
  weight,
  arrow,
  tone,
  className,
  children,
  type = "submit",
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & TextLinkStyle) {
  return (
    <button
      type={type}
      className={classes({ size, weight, tone }, [s.reset, className].filter(Boolean).join(" "))}
      {...rest}
    >
      <Content arrow={arrow}>{children}</Content>
    </button>
  );
}

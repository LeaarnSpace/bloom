"use client";

import type { ComponentProps } from "react";
import { illustrationMarkup } from "./illustration-markup";
import s from "./illustration.module.css";

// The animated hero artwork shared by every coming-soon design (418 x 275 in Figma).
// Decorative only. Animation stops when the visitor prefers reduced motion.
// A client component, so after the server-rendered HTML the markup comes from a
// cached script instead of being repeated in every page's RSC payload.
export function HeroIllustration({ className, ...rest }: Omit<ComponentProps<"div">, "children">) {
  return (
    <div
      className={className ? `${s.root} ${className}` : s.root}
      {...rest}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: illustrationMarkup }}
    />
  );
}

"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { cx } from "../class-names";
import s from "./morph-text.module.css";

// One ResizeObserver for every MorphText on the page: each watched text maps to
// its MorphText's measure, run once per batch however many of its texts changed.
const onResize = new Map<Element, () => void>();
let observer: ResizeObserver | undefined;

function watch(elements: Element[], measure: () => void): () => void {
  observer ??= new ResizeObserver((entries) => {
    for (const run of new Set(entries.map((e) => onResize.get(e.target)))) run?.();
  });
  for (const element of elements) {
    onResize.set(element, measure);
    observer.observe(element);
  }
  return () => {
    for (const element of elements) {
      onResize.delete(element);
      observer?.unobserve(element);
    }
  };
}

type MorphTextProps = {
  /** The text shown at rest. */
  children: ReactNode;
  /** The text shown on hover. Without it, the text just fades out. */
  to?: ReactNode;
  /** Styles for the hover text, when it shouldn't look like the text it replaces. */
  toClassName?: string;
  /**
   * "top" (default): the two texts share a top-left corner and the box is as
   * big as the larger one. "bottom": they share a bottom-left corner and the
   * box keeps the resting text's size; a taller hover text grows upwards.
   */
  anchor?: "top" | "bottom";
};

// Text that morphs into other text while its hover group (see hover-group.ts)
// is hovered. Motion from the "Hover to Reveal" reference (user request,
// 2026-11-19): each text scales to the other's size from the shared corner
// while they cross-fade, so the text appears to stretch into its replacement.
// Works with any text, and the layout never moves.
//
// The scales come from measuring both texts (kept up to date as they re-wrap).
// Before that, or without JS, it is a plain cross-fade.
export function MorphText({ children, to, toClassName, anchor = "top" }: MorphTextProps) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = ref.current;
    const [from, target] = root ? Array.from(root.children) : [];
    if (!(root && from instanceof HTMLElement && target instanceof HTMLElement)) return;

    // offsetWidth/offsetHeight ignore the scales applied here, so measuring
    // mid-animation is safe.
    const measure = () => {
      if (!from.offsetWidth || !from.offsetHeight || !target.offsetWidth || !target.offsetHeight) return;
      root.style.setProperty("--morph-x", String(target.offsetWidth / from.offsetWidth));
      root.style.setProperty("--morph-y", String(target.offsetHeight / from.offsetHeight));
    };
    return watch([from, target], measure);
  }, []);

  return (
    <span ref={ref} className={cx(s.morph, anchor === "bottom" && s.bottom)}>
      <span className={s.from}>{children}</span>
      {to === undefined ? null : (
        <span className={cx(s.to, toClassName)} aria-hidden="true">
          {to}
        </span>
      )}
    </span>
  );
}

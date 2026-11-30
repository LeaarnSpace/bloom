"use client";

import { useEffect, useRef, type ReactNode } from "react";
import s from "./Layout.module.css";

// Disclosure menu on a native <details>, so it opens without JavaScript; the
// script only closes it on outside click, Escape and navigation.
// `compact` sizes the panel to its content (filter menus) instead of the
// 360px account panel.
export function Menu({
  trigger,
  label,
  compact,
  children,
}: {
  trigger: ReactNode;
  label?: string;
  compact?: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const close = () => el.removeAttribute("open");
    const onPointer = (e: PointerEvent) => {
      if (!el.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && el.open) {
        close();
        el.querySelector("summary")?.focus();
      }
    };
    const onClick = (e: MouseEvent) => {
      if ((e.target as Element).closest("a")) close();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    el.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
      el.removeEventListener("click", onClick);
    };
  }, []);

  return (
    <details ref={ref} className={`${s.menu} ${compact ? s.menuCompact : ""}`}>
      <summary className={s.menuTrigger} aria-label={label}>
        {trigger}
      </summary>
      <div className={s.menuPanel}>{children}</div>
    </details>
  );
}

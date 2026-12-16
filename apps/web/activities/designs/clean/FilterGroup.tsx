"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { ToggleIcon } from "@/events/components/icons";
import { cx } from "@/events/lib/cx";
import { WIDE } from "@/events/components/FilterSheet";
import f from "@/events/designs/clean/filters.module.css";
import s from "./filters.module.css";

/**
 * A group of filter choices: a dropdown in the panel on wide screens, a
 * section that folds in the phone sheet. Both are the one <details>, so it
 * works without JavaScript; this closes the dropdown as a menu would close.
 */
export function FilterGroup({
  title,
  value,
  children,
}: {
  title: string;
  /** What's chosen, or what to choose. */
  value: { text: string; chosen: boolean };
  children: ReactNode;
}) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const details = ref.current!;
    const close = () => {
      if (matchMedia(WIDE).matches) details.open = false;
    };
    const onLeave = (e: Event) => {
      if (details.open && !details.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || !details.open || !matchMedia(WIDE).matches) return;
      close();
      details.querySelector("summary")!.focus();
    };
    document.addEventListener("pointerdown", onLeave);
    document.addEventListener("focusin", onLeave);
    details.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onLeave);
      document.removeEventListener("focusin", onLeave);
      details.removeEventListener("keydown", onKey);
    };
  }, []);
  return (
    <details ref={ref} className={cx(f.group, s.group)}>
      <summary>
        <span className={cx(f.groupTitle, s.label)}>
          {title}
          <span className={cx(f.groupNote, s.value)} data-chosen={value.chosen || undefined}>
            {value.text}
          </span>
        </span>
        <ToggleIcon className={cx(f.toggle, s.toggle)} />
      </summary>
      <div className={s.options}>{children}</div>
    </details>
  );
}

"use client";

import { useEffect, useRef } from "react";

// Placed after the results: asks for more once the visitor scrolls near it.
// Each batch re-renders it with a new onMore, so it looks again and keeps
// asking while it is still in view.
export function LoadMore({ onMore }: { onMore: () => void }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      onMore();
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          observer.disconnect();
          onMore();
        }
      },
      // Also when it is already above the screen (the visitor jumped to the end).
      { rootMargin: "100000px 0px 800px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [onMore]);

  return <div ref={ref} aria-hidden />;
}

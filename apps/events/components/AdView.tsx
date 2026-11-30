"use client";

import { useEffect, useRef, type ReactNode } from "react";

// Wraps an ad and reports one view once at least half of it has been on
// screen for a second (the usual display-ad rule). One per page load.
export function AdView({ viewUrl, className, children }: { viewUrl: string; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        clearTimeout(timer);
        if (!entry?.isIntersecting) return;
        timer = setTimeout(() => {
          observer.disconnect();
          if (!navigator.sendBeacon?.(viewUrl)) void fetch(viewUrl, { method: "POST", keepalive: true });
        }, 1000);
      },
      { threshold: 0.5 },
    );
    observer.observe(el);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, [viewUrl]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

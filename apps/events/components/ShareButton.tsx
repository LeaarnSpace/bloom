"use client";

import { useState, type ReactNode } from "react";

// Opens the phone's share sheet, or copies the link where there isn't one.
export function ShareButton({
  path,
  title,
  className,
  children,
}: {
  path: string;
  title: string;
  className?: string;
  children: ReactNode;
}) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className={className}
      aria-label={copied ? "Link copied" : `Share ${title}`}
      title={copied ? "Link copied" : "Share"}
      onClick={async () => {
        const url = new URL(path, window.location.origin).toString();
        if (navigator.share) {
          await navigator.share({ title, url }).catch(() => undefined);
          return;
        }
        await navigator.clipboard?.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }}
    >
      {children}
    </button>
  );
}

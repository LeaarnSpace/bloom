"use client";

import { Icon } from "@bloom/app-ui";
import { useState, type ReactNode } from "react";

// Shares a public link with the device share sheet, or copies it where that
// isn't available. The visible label never changes; the result is announced.
export function ShareButton({
  url,
  title,
  className,
  children,
}: {
  url: string;
  title: string;
  className?: string;
  children?: ReactNode;
}) {
  const [status, setStatus] = useState("");
  async function share() {
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setStatus("Link copied");
    } catch {
      // Cancelled share sheets are not an error.
    }
  }
  return (
    <>
      <button type="button" className={className} onClick={share} aria-label={children ? undefined : `Share ${title}`}>
        {children ?? <Icon name="share" />}
      </button>
      <span role="status" className="visually-hidden">
        {status}
      </span>
    </>
  );
}

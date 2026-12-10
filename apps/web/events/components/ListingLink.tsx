"use client";

import type { AnchorHTMLAttributes } from "react";
import { goTo, isPlainClick } from "@/events/lib/navigate";

// A link to another view of the What's on listing (a date, a filter chip,
// "Clear all"). Clicking it changes the results in place, without a server
// request or a scroll jump; opening it in a new tab works as a normal link.
export function ListingLink({ href, onClick, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  return (
    <a
      {...props}
      href={href}
      data-listing=""
      onClick={(e) => {
        onClick?.(e);
        if (!isPlainClick(e)) return;
        e.preventDefault();
        goTo(href);
      }}
    />
  );
}

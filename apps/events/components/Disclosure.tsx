"use client";

import { useState, type DetailsHTMLAttributes } from "react";

// A <details> that starts open or closed and is then the visitor's to toggle.
// A plain <details open={…}> would snap shut or open again whenever the page
// re-renders with a different value (e.g. after a filter is applied).
export function Disclosure({
  defaultOpen = false,
  ...props
}: Omit<DetailsHTMLAttributes<HTMLDetailsElement>, "open"> & { defaultOpen?: boolean }) {
  const [open] = useState(defaultOpen);
  return <details open={open} {...props} />;
}

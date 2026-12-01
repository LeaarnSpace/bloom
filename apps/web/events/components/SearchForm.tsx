"use client";

import Form from "next/form";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { goTo, isListing } from "@/events/lib/navigate";
import { withBase } from "@/events/lib/paths";

// The header's search box (a field named "q" inside). On the listing it
// changes the results in place, like the filters; from an event page it opens
// the listing. It follows the URL, so removing the search elsewhere (Clear
// all, the back button) empties it.
export function SearchForm({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLFormElement>(null);
  const path = usePathname();
  const q = useSearchParams().get("q") ?? "";

  useEffect(() => {
    const field = ref.current?.elements.namedItem("q");
    if (field instanceof HTMLInputElement && isListing(path)) field.value = q;
  }, [path, q]);

  return (
    <Form
      ref={ref}
      action={withBase("/")}
      role="search"
      className={className}
      onSubmit={(e) => {
        if (!isListing(window.location.pathname)) return;
        e.preventDefault();
        const text = String(new FormData(e.currentTarget).get("q") ?? "").trim();
        goTo(withBase(text ? `/?q=${encodeURIComponent(text)}` : "/"));
      }}
    >
      {children}
    </Form>
  );
}

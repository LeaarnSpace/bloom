"use client";

import Form from "next/form";
import { useEffect, useRef, type ReactNode } from "react";
import { isListing } from "@/events/lib/navigate";
import { goTo } from "@/site/lib/navigate";
import { withBase } from "@/events/lib/paths";
import { useUrlSearch } from "@/site/components/url-search";

// The header's search box (a field named "q" inside). On the listing it
// changes the results in place, like the filters; from an event page it opens
// the listing. It follows the URL, so removing the search elsewhere (Clear
// all, the back button) empties it.
export function SearchForm({
  className,
  onSearch,
  children,
}: {
  className?: string;
  /** Told what was searched for (the phone search panel keeps it and closes). */
  onSearch?: (text: string) => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLFormElement>(null);
  const q = new URLSearchParams(useUrlSearch()).get("q") ?? "";

  useEffect(() => {
    const field = ref.current?.elements.namedItem("q");
    if (field instanceof HTMLInputElement && isListing(window.location.pathname)) field.value = q;
  }, [q]);

  return (
    <Form
      ref={ref}
      action={withBase("/")}
      role="search"
      className={className}
      data-listing=""
      onSubmit={(e) => {
        const text = String(new FormData(e.currentTarget).get("q") ?? "").trim();
        onSearch?.(text);
        if (!isListing(window.location.pathname)) return;
        e.preventDefault();
        goTo(withBase(text ? `/?q=${encodeURIComponent(text)}` : "/"));
      }}
    >
      {children}
    </Form>
  );
}

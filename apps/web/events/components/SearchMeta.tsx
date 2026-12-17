"use client";

import { useEffect } from "react";
import { BROWSE_COPY } from "@/events/lib/browse";
import { useUrlSearch } from "@/site/components/url-search";

// A search's results page: its own tab title, and kept out of search engines.
// Set in the browser, as the page itself is static. Next.js may write the
// page's own title after this runs, so it is kept in place while searching.
export function SearchMeta() {
  const text = new URLSearchParams(useUrlSearch()).get("q")?.trim();
  useEffect(() => {
    if (!text) return;
    const title = document.title;
    const wanted = `${BROWSE_COPY.resultsFor(text)} · Bloom`;
    const keep = () => {
      if (document.title !== wanted) document.title = wanted;
    };
    const robots = Object.assign(document.createElement("meta"), { name: "robots", content: "noindex" });
    document.head.append(robots);
    keep();
    const watch = new MutationObserver(keep);
    watch.observe(document.head, { subtree: true, childList: true, characterData: true });
    return () => {
      watch.disconnect();
      robots.remove();
      document.title = title;
    };
  }, [text]);
  return null;
}

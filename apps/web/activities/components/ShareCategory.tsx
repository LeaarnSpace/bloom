"use client";

import type { ReactNode } from "react";
import { BloomIcon } from "@bloom/brand-icon/logo";
import type { CategorySlug } from "@bloom/core";
import share from "@/events/components/share.module.css";
import { SharePopover } from "@/events/components/SharePopover";
import { ShareSheet } from "@/events/components/ShareSheet";
import { useToday } from "@/events/components/url-search";
import { categoryShareHref, categoryShareText } from "@/activities/lib/share";

/** The share pill beside the sort: a link to the category being looked at, or to every activity. */
export function ShareCategory({
  category,
  today: built,
  className,
  children,
}: {
  category?: CategorySlug;
  /** The day the page was built for. */
  today: string;
  /** The design's pill. */
  className?: string;
  /** The design's share icon. */
  children: ReactNode;
}) {
  const today = useToday(built);
  const { title, line } = categoryShareText(category);
  return (
    <SharePopover
      label="Share these activities"
      className={className}
      panel={(close) => (
        <ShareSheet
          title={title}
          lines={[line]}
          path={categoryShareHref(category, today)}
          picture={<BloomIcon className={share.bloom} />}
          pictureColour="#d1e0f7"
          close={close}
        />
      )}
    >
      {children}
    </SharePopover>
  );
}

"use client";

import type { ReactNode } from "react";
import { SharePopover } from "@/site/components/SharePopover";
import { ShareSheet } from "@/site/components/ShareSheet";
import type { ActivityCard } from "@/activities/lib/card";
import { activityHref } from "@/activities/lib/paths";
import { activityShareDetails } from "@/activities/lib/share";
import { ActivityPicture } from "./ActivityPicture";

/** Opens Bloom's share panel for an activity. */
export function ShareActivity({
  activity,
  className,
  children,
}: {
  activity: ActivityCard;
  className?: string;
  children: ReactNode;
}) {
  return (
    <SharePopover
      label={`Share ${activity.title}`}
      className={className}
      panel={(close) => {
        // The same words as the preview picture (share-picture.ts).
        const { dates, place, price } = activityShareDetails(activity);
        return (
          <ShareSheet
            title={activity.title}
            lines={[dates, [place, price].filter(Boolean).join(" · ")].filter(Boolean)}
            path={activityHref(activity)}
            picture={<ActivityPicture activity={activity} sizes="3.5rem" />}
            close={close}
          />
        );
      }}
    >
      {children}
    </SharePopover>
  );
}

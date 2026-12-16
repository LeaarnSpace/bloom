"use client";

import type { ReactNode } from "react";
import { SharePopover } from "@/events/components/SharePopover";
import { ShareSheet } from "@/events/components/ShareSheet";
import { placeText, priceText, type ActivityCard } from "@/activities/lib/card";
import { activityHref } from "@/activities/lib/paths";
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
      panel={(close) => (
        <ShareSheet
          title={activity.title}
          lines={[activity.when, `${placeText(activity)} · ${priceText(activity)}`].filter(Boolean)}
          path={activityHref(activity)}
          picture={<ActivityPicture activity={activity} sizes="4rem" />}
          close={close}
        />
      )}
    >
      {children}
    </SharePopover>
  );
}

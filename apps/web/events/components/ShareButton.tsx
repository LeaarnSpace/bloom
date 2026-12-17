"use client";

import type { ReactNode } from "react";
import type { LocalDate } from "@bloom/core";
import { pastelFor } from "@/site/lib/art";
import type { CardEvent } from "@/events/lib/card-event";
import { eventHref } from "@/events/lib/links";
import { shareDetails } from "@/events/lib/share";
import { EventPicture, hasEventPicture } from "./EventPicture";
import { ImagePlaceholderIcon } from "@/site/components/icons";
import { SharePopover } from "@/site/components/SharePopover";
import { ShareSheet } from "@/site/components/ShareSheet";

/** Shares an event's page, opened on one day. */
export function ShareButton({
  event,
  date,
  className,
  children,
}: {
  event: CardEvent;
  date: LocalDate;
  className?: string;
  children: ReactNode;
}) {
  return (
    <SharePopover
      label={`Share ${event.title}`}
      className={className}
      panel={(close) => {
        const { dates, place, price } = shareDetails(event, date);
        return (
          <ShareSheet
            title={event.title}
            lines={[dates, [place, price].filter(Boolean).join(" · ")]}
            path={eventHref({ event, date })}
            picture={
              hasEventPicture(event, "card") ? <EventPicture event={event} use="card" /> : <ImagePlaceholderIcon />
            }
            pictureColour={pastelFor(event.id)}
            close={close}
          />
        );
      }}
    >
      {children}
    </SharePopover>
  );
}

import type { BloomEvent } from "@bloom/core";
import { artworkImage, detailsImage } from "@/site/lib/share-image";
import { pastelFor } from "@/site/lib/art";
import { BROWSE_COPY } from "./browse";
import type { PeriodText } from "./periods";
import { shareDetails } from "./share";
import { loadEventPicture } from "./share-picture";

// What's on's preview pictures, drawn with site/lib/share-image.tsx.

/** An event's picture: its photo, with its dates, location and price. */
export async function shareImage(event: BloomEvent): Promise<Uint8Array> {
  return detailsImage({
    photo: await loadEventPicture(event),
    colour: pastelFor(event.id),
    details: shareDetails(event),
  });
}

/** The picture for what's on today, this week, this weekend or this month, with its dates. */
export const periodImage = ({ when, range }: PeriodText) =>
  artworkImage({ lead: BROWSE_COPY.titleStart, headline: when, line: range });

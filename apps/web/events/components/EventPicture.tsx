import { eventCropUrl, eventPicture, type BloomEvent } from "@bloom/core";
import s from "./EventPicture.module.css";

type Picture = Pick<BloomEvent, "imageUrl" | "pageImageUrl" | "imageCardCrop" | "imagePageCrop">;

/** Whether the event has a picture for that box (the page may have its own). */
export const hasEventPicture = (event: Picture, use: "card" | "page") => !!eventPicture(event, use);

// An event's picture filling its box (the box sets the size and must be
// position: relative). Cards show the event's picture; the event page shows
// its own picture when it has one, else the same. Shows the copy Bloom cut for
// that box from the area chosen in the back office, so both designs show
// exactly the same; pictures without one are cropped to fill around the centre.
export function EventPicture({
  event,
  use,
  className,
}: {
  event: Picture;
  use: "card" | "page";
  /** The design's own extra class (e.g. to hide it on phones). */
  className?: string;
}) {
  const picture = eventPicture(event, use);
  if (!picture) return null;
  const src = eventCropUrl(picture.url, use, picture.crop) ?? picture.url;
  return (
    // Organiser pictures come from any host (and Bloom's own copies from the CDN), so no next/image.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      className={[s.picture, className].filter(Boolean).join(" ")}
      loading={use === "card" ? "lazy" : undefined}
    />
  );
}

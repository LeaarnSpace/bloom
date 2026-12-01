import { eventCropUrl, type BloomEvent } from "@bloom/core";
import s from "./EventPicture.module.css";

type Picture = Pick<BloomEvent, "imageUrl" | "imageCardCrop" | "imagePageCrop">;

// An event's picture filling its box (the box sets the size and must be
// position: relative). Shows the copy Bloom cut for that box from the area
// chosen in the back office, so both designs show exactly the same; pictures
// without one are cropped to fill around the centre.
export function EventPicture({
  event,
  use,
  className,
}: {
  event: Picture & { imageUrl: string };
  use: "card" | "page";
  /** The design's own extra class (e.g. to hide it on phones). */
  className?: string;
}) {
  const src =
    eventCropUrl(event.imageUrl, use, use === "card" ? event.imageCardCrop : event.imagePageCrop) ?? event.imageUrl;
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

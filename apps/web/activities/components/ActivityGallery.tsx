"use client";

import { useState } from "react";
import type { CategorySlug } from "@bloom/core";
import type { Picture } from "@/activities/lib/pictures";
import { ActivityPicture } from "./ActivityPicture";
import s from "./activity-gallery.module.css";

/**
 * The activity page's pictures: the one shown fills `boxClassName` (732 × 472),
 * and with more than one, every picture is a 140 × 100 thumbnail under it that
 * shows it there. Each design places the box and the row (`rowClassName`).
 */
export function ActivityGallery({
  activity,
  photos,
  boxClassName,
  rowClassName,
}: {
  activity: { picture?: Picture; category: CategorySlug; title: string };
  /** The photos besides the cover. */
  photos: Picture[];
  boxClassName?: string;
  rowClassName?: string;
}) {
  const pictures = activity.picture ? [activity.picture, ...photos] : photos;
  const [shown, setShown] = useState(0);
  const picture = pictures[shown];

  return (
    <>
      <div className={boxClassName}>
        <ActivityPicture activity={{ ...activity, picture }} sizes="min(100vw - 2rem, 45.75rem)" eager />
      </div>
      {pictures.length > 1 && (
        <ul className={`${s.row} ${rowClassName ?? ""}`} aria-label={`Photos of ${activity.title}`}>
          {pictures.map((p, i) => (
            <li key={p.src}>
              <button
                type="button"
                className={s.thumb}
                aria-pressed={i === shown}
                aria-label={`Show photo ${i + 1} of ${pictures.length}`}
                onClick={() => setShown(i)}
              >
                {/* Already sized on the CDN, so no next/image. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.src} srcSet={p.srcSet} sizes={p.srcSet && "8.75rem"} alt="" loading="lazy" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

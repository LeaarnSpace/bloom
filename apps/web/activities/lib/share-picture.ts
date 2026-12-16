import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { pictureSizeKey } from "@bloom/core";
import { services } from "@/services";
import { loadActivityPage } from "./detail";
import { activityShareDetails } from "./share";
import { detailsImage } from "@/events/lib/share-image";

/** An activity's preview picture: its cover (or its category's illustration) and details. null when it isn't on the site. */
export async function activityImage(id: string): Promise<Uint8Array | null> {
  const page = await loadActivityPage(id);
  if (!page) return null;
  return detailsImage({
    photo: (await cover(id)) ?? (await illustration(page.card.category)),
    colour: "#d1e0f7",
    details: activityShareDetails(page.card),
  });
}

// From the private store, which always has every size (the public bucket has copies).
async function cover(id: string): Promise<Uint8Array | undefined> {
  const file = (await services.listings.getById(id))?.cover;
  const width = file?.sizes?.at(-1);
  if (!file || !width) return undefined;
  return (await services.files.get(pictureSizeKey(file.key, width)).catch(() => null))?.bytes;
}

const illustration = (category: string) =>
  readFile(join(process.cwd(), "public/activities-art", `${category}.webp`)).catch(() => undefined);

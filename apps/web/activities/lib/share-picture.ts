import { BLOOM_PASTEL } from "@/site/lib/art";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { services } from "@/services";
import { loadActivityPage } from "./detail";
import { activityShareDetails } from "./share";
import { detailsImage } from "@/site/lib/share-image";

/** An activity's preview picture: its cover (or its category's illustration) and details. null when it isn't on the site. */
export async function activityImage(id: string): Promise<Uint8Array | null> {
  const page = await loadActivityPage(id);
  if (!page) return null;
  return detailsImage({
    photo: (await cover(page.coverKey)) ?? (await illustration(page.card.category)),
    colour: BLOOM_PASTEL,
    details: activityShareDetails(page.card),
  });
}

// The cover's largest size, from the private store (the page keeps its key).
const cover = async (key: string | undefined) =>
  key ? (await services.files.get(key).catch(() => null))?.bytes : undefined;

const illustration = (category: string) =>
  readFile(join(process.cwd(), "public/activities-art", `${category}.webp`)).catch(() => undefined);

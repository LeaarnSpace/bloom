import type { Metadata } from "next";
import { platformToday, type CategorySlug } from "@bloom/core";
import { sharePreview } from "@/lib/share-preview";
import { loadActivities } from "./catalogue";
import { pageTitle } from "./copy";
import { categoryHeadline, categoryImageUrl, categoryShareText } from "./share";

/** The title and link preview of /activities, or of one category's page. */
export async function categoryMetadata(category?: CategorySlug): Promise<Metadata> {
  const all = await loadActivities(platformToday());
  const count = category ? all.filter((a) => a.categories.includes(category)).length : all.length;
  return {
    title: pageTitle(category),
    description: "Explore on Bloom",
    ...sharePreview({
      title: categoryHeadline(count, category),
      url: categoryImageUrl(category),
      alt: categoryShareText(category).title,
    }),
  };
}

import { categoryBySlug, type CategorySlug, type LocalDate } from "@bloom/core";
import { routes } from "@bloom/design-kit";
import type { ShareDetails } from "@/events/lib/share";
import { placeText, priceText, type ActivityCard } from "./card";

// What a shared activity, category or provider says, as events do
// (events/lib/share.ts): the dates, the location, then the price.

export const activityShareDetails = (card: ActivityCard): ShareDetails => ({
  dates: card.run,
  place: placeText(card),
  price: priceText(card),
});

// The preview pictures' addresses. `v` changes with the activity, so apps that
// keep pictures by address fetch the new one.
export const activityImageUrl = (id: string, version: string) =>
  `/activities/share/${id}?v=${Date.parse(version).toString(36)}`;
export const categoryImageUrl = (category?: CategorySlug) => `/activities/share/category/${category ?? ALL}`;
export const providerImageUrl = (slug: string) => `/activities/share/provider/${slug}`;

/** Stands for every category in categoryImageUrl. */
export const ALL = "all";

/** The words on a category's picture, and on its share panel. */
export function categoryShareText(category?: CategorySlug) {
  const name = category && categoryBySlug(category)?.short;
  const lead = "Fun activities for kids";
  return {
    lead,
    headline: name ? `in ${name}` : "on Bloom",
    line: "Ages 5 to 15",
    title: name ? `${lead} in ${name}` : lead,
  };
}

/** The bold line under the picture: "There are 3 activities in STEM". */
export function categoryHeadline(count: number, category?: CategorySlug): string {
  const { title } = categoryShareText(category);
  if (!count) return title;
  const name = category && categoryBySlug(category)?.short;
  return `There ${count === 1 ? "is 1 activity" : `are ${count} activities`} ${name ? `in ${name}` : "for kids"}`;
}

/**
 * The address to share. `d` (the day it was shared) does nothing on the page:
 * it makes a later link a new address, so chat apps count the activities again
 * instead of showing a saved preview.
 */
export const categoryShareHref = (category: CategorySlug | undefined, today: LocalDate) =>
  `${routes.activities(category)}?d=${today}`;

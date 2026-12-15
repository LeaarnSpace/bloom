import type { LocalDate } from "@bloom/core";
import type { CardEvent } from "./card-event";
import { runLabel, shortDate, timeRange, weekdayLong } from "./dates";
import { frequencyPill, placeLabel, priceSummary } from "./format";
import { withBase } from "./paths";

// What a shared event says: always the dates, then the location, then the
// price. Used by the share panel, the messages it writes, and the preview
// (picture and text) that chat apps show under the link.

/** The preview picture's size: what WhatsApp, Facebook and X ask for. */
export const SHARE_IMAGE = { width: 1200, height: 630 } as const;

/**
 * The preview picture's address. `version` changes with the event, so apps
 * that keep pictures by address fetch the new one.
 */
export const shareImageUrl = (slug: string, version: string) =>
  withBase(`/share/${slug}?v=${Date.parse(version).toString(36)}`);

type Schedule = Pick<CardEvent, "repeats" | "startDate" | "repeatUntil" | "days">;

/** All of an event's dates in a few words: "12 Dec – 3 Jan", "Every Saturday", "Sat 19 Dec". */
export function allDates(event: Schedule): string {
  if (event.repeats === "weekly") return `Every ${weekdayLong(event.startDate)}`;
  if (event.repeats === "daily") return runLabel(event) ?? frequencyPill(event);
  return shortDate(event.startDate);
}

export interface ShareDetails {
  dates: string;
  place: string;
  price: string;
}

/** The three details, for one day ("Sat 19 Dec, 9:00 – 10:30am") or, without a date, the whole event. */
export function shareDetails(event: CardEvent, date?: LocalDate): ShareDetails {
  return {
    dates: date ? `${shortDate(date)}, ${timeRange(event.startTime, event.endTime)}` : allDates(event),
    place: placeLabel(event),
    price: priceSummary(event),
  };
}

const lines = ({ dates, place, price }: ShareDetails) => [dates, place, price].filter(Boolean);

/** The details on one line: "12 Dec – 3 Jan · Lekki, Lagos · From ₦4,500". */
export const shareLine = (details: ShareDetails) => lines(details).join(" · ");

/** The message sent with the link: the title, then each detail on its own line. */
export const shareMessage = (title: string, details: ShareDetails) => [title, ...lines(details)].join("\n");

/** Each app's own "write a post" address, filled in. Facebook takes only the link. */
export function shareLinks(title: string, message: string, url: string) {
  const q = encodeURIComponent;
  return {
    whatsapp: `https://wa.me/?text=${q(`${message}\n${url}`)}`,
    messages: `sms:?&body=${q(`${message}\n${url}`)}`,
    telegram: `https://t.me/share/url?url=${q(url)}&text=${q(message)}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${q(url)}`,
    x: `https://x.com/intent/post?text=${q(message)}&url=${q(url)}`,
    threads: `https://www.threads.com/intent/post?text=${q(message)}&url=${q(url)}`,
    gmail: `https://mail.google.com/mail/?view=cm&fs=1&su=${q(title)}&body=${q(`${message}\n\n${url}`)}`,
    email: `mailto:?subject=${q(title)}&body=${q(`${message}\n\n${url}`)}`,
  };
}

import type { LocalDate } from "@bloom/core";
import type { CardEvent } from "./card-event";
import { runLabel, shortDate, timeRange, weekdayLong } from "./dates";
import { frequencyPill, placeLabel, priceSummary } from "./format";
import { withBase } from "./paths";

// What a shared event says: always the dates, then the location, then the
// price. Used by the share panel, the emails it writes, and the preview
// picture that chat apps show for the link.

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

/** An email's text: the title, each detail on its own line, then the link. */
const emailText = (title: string, details: ShareDetails, url: string) => [title, ...lines(details), "", url].join("\n");

/**
 * Each app's own "write a post" address, filled in. Chat and social apps get
 * only the link: their preview of it already shows the event, and WhatsApp hides
 * the long address when nothing else is in the message. Emails don't preview links, so they say it in words.
 */
export function shareLinks(title: string, details: ShareDetails, url: string) {
  const q = encodeURIComponent;
  const link = q(url);
  const email = q(emailText(title, details, url));
  return {
    whatsapp: `https://wa.me/?text=${link}`,
    messages: `sms:?&body=${link}`,
    telegram: `https://t.me/share/url?url=${link}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${link}`,
    x: `https://x.com/intent/post?url=${link}`,
    threads: `https://www.threads.com/intent/post?url=${link}`,
    gmail: `https://mail.google.com/mail/?view=cm&fs=1&su=${q(title)}&body=${email}`,
    email: `mailto:?subject=${q(title)}&body=${email}`,
  };
}

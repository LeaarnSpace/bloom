import { ageRangeLabel, type BloomEvent } from "@bloom/core";
import { runLabel, timeRange } from "./dates";
import { initials, mapsUrl } from "@/site/lib/format";
import { discount, fullAddress, perLabel, price, priceSummary, frequencyPill } from "./format";
import { withBase } from "./paths";
import { siteUrl } from "@/site/lib/site";

/**
 * Everything an event page says about the event, worded once for both designs
 * (each only lays it out). The day being looked at is chosen in the browser
 * (components/ChosenDate.tsx), so nothing here depends on it.
 */
export interface EventDetailModel {
  weekly: boolean;
  /** "session" for weekly events, else "event" ("About this session"). */
  kind: "session" | "event";
  /** How often it happens, from its dates. */
  frequencyPill: string;
  /** The dates a daily event runs between ("12 Dec – 3 Jan"). */
  runs?: string;
  initials: string;
  /** "9:00 – 10:30am" */
  time: string;
  ages: string;
  /** Empty for online events. */
  address: string;
  directions: string;
  place: { main: string; sub: string };
  /** The price fact: "₦3,500 per child", "Free", or "From ₦5,000" with tiers. */
  priceLine: string;
  /**
   * The price box (events without tiers; tiers list their own prices and
   * discounts). `label` is "BLOOM DISCOUNT" only when the one price is discounted.
   */
  priceBox: {
    label: "BLOOM DISCOUNT" | "ENTRY";
    amount: string;
    /** "per child"; empty when free. */
    per: string;
    discount?: { percent: number; was: string; saving: string };
  };
  backHref: string;
  /** "Report a concern": an email to Bloom; undefined without an address (the line is left out). */
  reportHref?: string;
}

export function eventDetailModel(event: BloomEvent): EventDetailModel {
  const weekly = event.repeats === "weekly";
  const address = event.online ? "" : fullAddress(event);
  const per = perLabel({ price: event.price });
  // A tiered event's price and originalPrice are its cheapest tier's; the
  // tiers show their own discounts, so the box never says "Bloom discount".
  const off = event.priceTiers ? undefined : discount(event);
  return {
    weekly,
    kind: weekly ? "session" : "event",
    frequencyPill: frequencyPill(event),
    runs: runLabel(event),
    initials: initials(event.organiserName),
    time: timeRange(event.startTime, event.endTime),
    ages: ageRangeLabel(event.ageMin, event.ageMax),
    address,
    directions: mapsUrl(address),
    place: event.online
      ? { main: "Online", sub: "The organiser shares the link" }
      : { main: address, sub: "Address as provided by the organiser" },
    priceLine: event.priceTiers ? priceSummary(event) : [price(event.price), per].filter(Boolean).join(" "),
    priceBox: {
      label: off ? "BLOOM DISCOUNT" : "ENTRY",
      amount: price(event.price),
      per,
      discount: off && { percent: off.percent, was: price(event.originalPrice!), saving: `Save ${price(off.saving)}` },
    },
    backHref: withBase("/"),
    reportHref: siteUrl.report(event.title),
  };
}

/** The event page's headings and notes, the same on both designs. */
export const EVENT_DETAIL_COPY = {
  datesLabel: "UPCOMING DATES",
  datesTitle: "Upcoming dates",
  whatToBring: "What to bring",
  where: "Where it happens",
  addressNote: "Address as provided by the organiser.",
  directions: "Get directions",
  safety: "Safety and trust",
  disclaimer:
    "Bloom lists events for information only. We do not take bookings or payment, so check details with the organiser before you go.",
  visit: "Visit organiser website",
  report: { lead: "Something not right about this event?", link: "Report a concern" },
  similarEyebrow: "MORE THIS WEEK",
  similarTitle: "Similar events",
} as const;

/** The ended or removed page's words, the same on both designs. */
export const ENDED_COPY = {
  eyebrow: "EVENT UNAVAILABLE",
  title: "This event has ended or been removed",
  lead: "The date may have passed, or the organiser may have asked us to take it down. Here is what is on this week.",
  thisWeek: "See this week's events",
  thisWeekend: "See this weekend",
  stillOnEyebrow: "HAPPENING THIS WEEK",
  stillOnTitle: "Still on this week",
  /** "Think this is a mistake? Contact us and we will check." around the link. */
  mistake: ["Think this is a mistake?", "Contact us", "and we will check."],
} as const;

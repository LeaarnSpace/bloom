"use client";

import type { ReactNode } from "react";
import { addDays } from "@bloom/core";
import { QUICK_VIEWS } from "@/events/lib/browse";
import { dayOfMonth, weekdayShort } from "@/events/lib/dates";
import type { Listing } from "@/events/lib/listing";
import { href, type ListingParams } from "@/events/lib/params";
import { ListingLink } from "@/site/components/ListingLink";
import { ScrollRow } from "./ScrollRow";

// The listing's date controls both designs share, each with its own classes.

/**
 * "This month · This week · Weekends". `mark` (clean's ✓) goes before every
 * label; the design shows it on the current one only.
 */
export function QuickViews({
  params,
  mark,
  classes,
}: {
  params: ListingParams;
  mark?: ReactNode;
  classes: { root?: string; link?: string };
}) {
  return (
    <nav className={classes.root} aria-label="Dates">
      {QUICK_VIEWS.map(({ view, label }) => (
        <ListingLink
          key={view}
          href={href(params, { view, date: undefined })}
          className={classes.link}
          aria-current={params.view === view && !params.date ? "page" : undefined}
        >
          {mark}
          {label}
        </ListingLink>
      ))}
    </nav>
  );
}

/** Today and the next days; each opens that day's events. */
export function DayStrip({
  params,
  listing,
  days: count,
  todayCurrent = false,
  todayWeekday = false,
  classes,
}: {
  params: ListingParams;
  listing: Listing;
  /** How many days, from today. */
  days: number;
  /** Mark today as the current day when no single day is chosen. */
  todayCurrent?: boolean;
  /** Today's number reads "Thu 10" (not "10"). */
  todayWeekday?: boolean;
  classes: {
    nav?: string;
    inner?: string;
    row: string | undefined;
    track: string | undefined;
    button: string | undefined;
    fade?: string;
    day: string | undefined;
    dayName: string | undefined;
    dayNumber?: string;
  };
}) {
  const current = params.view === "date" ? listing.plan.from : todayCurrent ? listing.today : undefined;
  const days = Array.from({ length: count }, (_, i) => addDays(listing.today, i));
  const row = (
    <ScrollRow
      label="days"
      classes={{ root: classes.row, track: classes.track, button: classes.button, fade: classes.fade }}
    >
      {days.map((date, i) => (
        <ListingLink
          key={date}
          href={href(params, { view: "date", date })}
          className={classes.day}
          aria-current={date === current ? "date" : undefined}
        >
          <span className={classes.dayName}>{i === 0 ? "Today" : weekdayShort(date)}</span>
          <span className={classes.dayNumber}>
            {i === 0 && todayWeekday ? `${weekdayShort(date)} ${dayOfMonth(date)}` : dayOfMonth(date)}
          </span>
        </ListingLink>
      ))}
    </ScrollRow>
  );
  return (
    <nav className={classes.nav} aria-label="Days">
      {classes.inner ? <div className={classes.inner}>{row}</div> : row}
    </nav>
  );
}

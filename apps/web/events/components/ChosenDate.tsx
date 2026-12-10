"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import type { LocalDate } from "@bloom/core";
import { dayOfMonth, longDate, monthShort, shortDate, weekdayLong, weekdayShort } from "@/events/lib/dates";
import { eventHref } from "@/events/lib/links";
import { ShareButton } from "./ShareButton";
import { useChosenDate } from "./url-search";

// The parts of an event page that depend on which day is being looked at
// (?date=, read in the browser so the page itself can be static). The rest of
// the page is drawn on the server.

/** The event's next dates and the day the page was built (see useChosenDate). */
export interface DateChoice {
  dates: LocalDate[];
  today: LocalDate;
}

const TEXT = {
  /** "Saturday, 12 Dec" */
  long: longDate,
  /** "Every Saturday" */
  every: (d: LocalDate) => `Every ${weekdayLong(d)}`,
  /** "Repeats every Saturday" */
  repeats: (d: LocalDate) => `Repeats every ${weekdayLong(d)}`,
} satisfies Record<string, (d: LocalDate) => string>;

/** The chosen day as text; `after` is added as is ("Saturday, 12 Dec  ·  9:00 – 10:30am"). */
export function ChosenDateText({
  choice,
  format,
  after = "",
}: {
  choice: DateChoice;
  format: keyof typeof TEXT;
  after?: string;
}) {
  return <>{TEXT[format](useChosenDate(choice.dates, choice.today)) + after}</>;
}

export interface DateTileClasses {
  root?: string;
  day?: string;
  number?: string;
  month?: string;
}

/** The date block over the picture: "SAT / 12 / DEC". */
export function ChosenDateTile({
  choice,
  classes,
  upperDay = true,
}: {
  choice: DateChoice;
  classes: DateTileClasses;
  /** "SAT" (clean) or "Sat" (warm). */
  upperDay?: boolean;
}) {
  const date = useChosenDate(choice.dates, choice.today);
  const day = weekdayShort(date);
  return (
    <p className={classes.root}>
      <span className={classes.day}>{upperDay ? day.toUpperCase() : day}</span>
      <span className={classes.number}>{dayOfMonth(date)}</span>
      <span className={classes.month}>{monthShort(date).toUpperCase()}</span>
    </p>
  );
}

/** "Upcoming dates" as chips; each opens the page on that day, the chosen one marked. */
export function DateChips({
  slug,
  choice,
  className,
  chipClassName,
  mark,
}: {
  slug: string;
  choice: DateChoice;
  className?: string;
  chipClassName?: string;
  /** Drawn before the chosen day's label (warm's tick). */
  mark?: ReactNode;
}) {
  const chosen = useChosenDate(choice.dates, choice.today);
  return (
    <ul className={className}>
      {choice.dates.map((date) => (
        <li key={date}>
          <Link
            href={eventHref({ event: { slug }, date })}
            className={chipClassName}
            aria-current={date === chosen ? "date" : undefined}
            scroll={false}
            replace
          >
            {date === chosen && mark}
            {shortDate(date)}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Shares the page on the chosen day. */
export function ShareChosenDate({
  slug,
  choice,
  title,
  className,
  children,
}: {
  slug: string;
  choice: DateChoice;
  title: string;
  className?: string;
  children: ReactNode;
}) {
  const date = useChosenDate(choice.dates, choice.today);
  return (
    <ShareButton path={eventHref({ event: { slug }, date })} title={title} className={className}>
      {children}
    </ShareButton>
  );
}

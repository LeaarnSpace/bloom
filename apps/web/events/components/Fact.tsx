import type { ReactNode } from "react";
import type { EventDetailModel } from "../lib/detail";
import { ChosenDateText, type DateChoice } from "./ChosenDate";

export interface FactClasses {
  root?: string;
  tile?: string;
  text?: string;
  /** "When", "Where"… (phones show it in place of the icon). */
  label?: string;
  main?: string;
  sub?: string;
}

/** The icon drawn for each fact, in the design's own style. */
export interface FactIcons {
  when: ReactNode;
  where: ReactNode;
  ages: ReactNode;
  price: ReactNode;
}

// An event page's facts (when, where, ages, price), worded once for both
// designs: each fact has an icon tile, a label, the fact, and a note under it.
// Each design supplies the icons and the look (which of icon or label shows).
export function EventFacts({
  model: m,
  choice,
  attendanceNote,
  icons,
  className,
  classes,
}: {
  model: EventDetailModel;
  choice: DateChoice;
  attendanceNote?: string;
  icons: FactIcons;
  className?: string;
  classes: FactClasses;
}) {
  return (
    <ul className={className}>
      <Fact
        classes={classes}
        icon={icons.when}
        label="When"
        main={<ChosenDateText choice={choice} format="long" after={`  ·  ${m.time}`} />}
        sub={m.weekly ? <ChosenDateText choice={choice} format="repeats" /> : undefined}
      />
      <Fact classes={classes} icon={icons.where} label="Where" main={m.place.main} sub={m.place.sub} />
      <Fact classes={classes} icon={icons.ages} label="Age band" main={m.ages} sub={attendanceNote} />
      <Fact
        classes={classes}
        icon={icons.price}
        label="Price"
        main={m.priceLine}
        sub="Entry fee is set by the organiser. Bloom does not take payment"
      />
    </ul>
  );
}

function Fact({
  icon,
  label,
  main,
  sub,
  classes,
}: {
  icon: ReactNode;
  label: string;
  main: ReactNode;
  sub?: ReactNode;
  classes: FactClasses;
}) {
  return (
    <li className={classes.root}>
      <span className={classes.tile} aria-hidden>
        {icon}
      </span>
      <span className={classes.text}>
        <span className={classes.label}>{label}</span>
        <span className={classes.main}>{main}</span>
        {sub && <span className={classes.sub}>{sub}</span>}
      </span>
    </li>
  );
}

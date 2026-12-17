"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { addDays } from "@bloom/core";
import { monthGrid } from "@/events/lib/calendar";
import { ChevronIcon } from "@/site/components/icons";
import s from "./date-picker.module.css";
import { goTo } from "@/site/lib/navigate";
import { withBase } from "@/events/lib/paths";

interface Props {
  today: string;
  selected?: string;
  /** Days that have at least one event (dots). */
  eventDays: string[];
  /** The page's other choices (filters, search), kept when a day is picked. */
  keep: string;
  className?: string;
  /** What the button says (each design draws its own). */
  label?: ReactNode;
  /** The design's chip and solid button, for the popover's quick picks and "Show events". */
  classes: { chip?: string; button?: string };
}

const WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"];
/** Phones, upright or sideways, draw the calendar in the page, not as a popover (date-picker.module.css). */
const PHONE = "(max-width: 47.9375em), (orientation: landscape) and (max-height: 30em) and (max-width: 63.9375em)";
const onPhone = () => window.matchMedia(PHONE).matches;
const monthTitle = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

// "▦ Pick a date" and its popover (Figma "Date picker popover", 1847:37217).
// Only the clean design draws the popover, so it keeps those colours in both;
// each design passes its own trigger label, chips and button. On phones the
// calendar is a card in the page instead (1947:33558): a day opens straight
// away and the calendar stays, open from the start on a picked day.
export function DatePicker({
  today,
  selected,
  eventDays,
  keep,
  className,
  label = "▦\u00a0\u00a0Pick a date",
  classes,
}: Props) {
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState((selected ?? today).slice(0, 7));
  const [chosen, setChosen] = useState(selected);
  const root = useRef<HTMLDivElement>(null);
  const popoverId = useId();
  const hasEvents = new Set(eventDays);

  // On a picked day, phones show the calendar it came from.
  useEffect(() => {
    setChosen(selected);
    if (selected && onPhone()) setOpen(true);
  }, [selected]);

  useEffect(() => {
    if (!open) return;
    // In the page (phones), scrolling past it leaves it open; another link or button closes it.
    const onPointer = (e: PointerEvent) => {
      const target = e.target as Element;
      if (root.current?.contains(target)) return;
      if (!onPhone() || target.closest("a, button")) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const go = (search: string) => {
    if (!onPhone()) setOpen(false);
    goTo(withBase(`/?${[search, keep].filter(Boolean).join("&")}`));
  };

  const shiftMonth = (by: number) => {
    const [y, m] = month.split("-").map(Number) as [number, number];
    const d = new Date(Date.UTC(y, m - 1 + by, 1));
    setMonth(d.toISOString().slice(0, 7));
  };
  const firstMonth = today.slice(0, 7);

  return (
    <div ref={root} className={s.root} data-listing="">
      <button
        type="button"
        className={className}
        aria-expanded={open}
        aria-controls={popoverId}
        data-selected={selected ? "" : undefined}
        onClick={() => setOpen((o) => !o)}
      >
        {label}
      </button>
      {open && (
        <div id={popoverId} role="dialog" aria-label="Pick a date" className={s.popover}>
          <div className={s.monthHeader}>
            <button
              type="button"
              className={s.monthButton}
              aria-label="Previous month"
              disabled={month <= firstMonth}
              onClick={() => shiftMonth(-1)}
            >
              <ChevronIcon direction="left" />
            </button>
            <p className={s.monthTitle} aria-live="polite">
              {monthTitle.format(new Date(`${month}-01T00:00:00Z`))}
            </p>
            <button type="button" className={s.monthButton} aria-label="Next month" onClick={() => shiftMonth(1)}>
              <ChevronIcon direction="right" />
            </button>
          </div>

          <div className={s.quick}>
            <button type="button" className={classes.chip} onClick={() => go(`view=date&date=${today}`)}>
              Today
            </button>
            <button type="button" className={classes.chip} onClick={() => go(`view=date&date=${addDays(today, 1)}`)}>
              Tomorrow
            </button>
            <button type="button" className={classes.chip} onClick={() => go("view=weekends")}>
              This weekend
            </button>
          </div>

          <table className={s.grid}>
            <thead>
              <tr>
                {WEEKDAYS.map((d, i) => (
                  <th key={i} scope="col">
                    {d}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {monthGrid(month).map((week) => (
                <tr key={week[0]}>
                  {week.map((date) => {
                    const past = date < today;
                    const outside = !date.startsWith(month);
                    return (
                      <td key={date}>
                        <button
                          type="button"
                          className={s.day}
                          data-outside={outside || undefined}
                          data-today={date === today || undefined}
                          aria-pressed={date === chosen}
                          disabled={past}
                          aria-label={`${date}${hasEvents.has(date) ? ", has events" : ""}`}
                          onClick={() => {
                            setChosen(date);
                            if (onPhone()) go(`view=date&date=${date}`);
                          }}
                        >
                          {Number(date.slice(8))}
                          {hasEvents.has(date) && <span className={s.dot} aria-hidden />}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>

          <p className={s.legend}>
            <span className={s.dot} aria-hidden />
            Days with events
          </p>

          <div className={s.footer}>
            <button type="button" className={s.clear} onClick={() => setChosen(undefined)}>
              Clear
            </button>
            <button
              type="button"
              className={`${classes.button} ${s.show}`}
              disabled={!chosen}
              onClick={() => chosen && go(`view=date&date=${chosen}`)}
            >
              Show events
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import { BLOOM_PASTEL } from "@/site/lib/art";
import { useState, type ReactNode } from "react";
import { BloomIcon } from "@bloom/brand-icon/logo";
import type { LocalDate } from "@bloom/core";
import type { ListingParams } from "@/events/lib/params";
import { PERIODS, periodHref, periodOfView, periodText, type Period } from "@/events/lib/periods";
import { SharePopover } from "@/site/components/SharePopover";
import { ShareSheet } from "@/site/components/ShareSheet";
import s from "@/site/components/share.module.css";

/** The share pill beside "Pick a date": a link to what's on today, this week, this weekend or this month. */
export function SharePeriod({
  params,
  today,
  className,
  icon,
}: {
  params: ListingParams;
  today: LocalDate;
  /** The design's pill. */
  className?: string;
  /** The design's share icon. */
  icon: ReactNode;
}) {
  return (
    <SharePopover
      label="Share what’s on"
      className={className}
      panel={(close) => (
        <PeriodSheet start={periodOfView(params.view, params.date, today)} today={today} close={close} />
      )}
    >
      {icon}
    </SharePopover>
  );
}

function PeriodSheet({
  start = "this-week",
  today,
  close,
}: {
  /** The period the page is showing, if it's one of them. */
  start?: Period;
  today: LocalDate;
  close: () => void;
}) {
  const [period, setPeriod] = useState<Period>(start);
  const { title, range } = periodText(period, today);
  return (
    <ShareSheet
      title={title}
      lines={[range]}
      path={periodHref(period, today)}
      picture={<BloomIcon className={s.bloom} />}
      pictureColour={BLOOM_PASTEL}
      close={close}
    >
      <div className={s.periods} role="group" aria-label="Which events to share">
        {PERIODS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            className={s.period}
            aria-pressed={id === period}
            onClick={() => setPeriod(id)}
          >
            {label}
          </button>
        ))}
      </div>
    </ShareSheet>
  );
}

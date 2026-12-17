import { cx } from "@bloom/core";
import * as Shared from "@/activities/components/DetailParts";
import type { ProviderSummary } from "@/activities/lib/detail";
import { DETAIL_COPY } from "@/activities/lib/detail-copy";
import { CheckIcon, PinIcon } from "@/site/components/icons";
import t from "@/site/designs/clean/tokens.module.css";
import s from "./detail.module.css";

// What the activity and provider pages both show.

export const Verified = () => <span className={cx(t.pill, t.pillDiscount)}>{DETAIL_COPY.verified}</span>;

export const Rating = ({ rating }: { rating?: ProviderSummary["rating"] }) => (
  <Shared.Rating rating={rating} className={s.rating} />
);

export const Place = ({ children }: { children: string }) => (
  <Shared.Place icon={<PinIcon />} className={s.place}>
    {children}
  </Shared.Place>
);

/** The provider's logo, or their initials. */
export const Avatar = ({ provider, className }: { provider: ProviderSummary; className?: string }) => (
  <Shared.ProviderLogo provider={provider} className={cx(s.avatar, className)} />
);

export function Checks({ checks }: { checks: ProviderSummary["checks"] }) {
  return (
    <ul className={s.checks}>
      {checks.map((check) => (
        <li key={check.title} className={s.check}>
          <span className={s.badge}>
            <CheckIcon />
          </span>
          <span className={s.checkText}>
            <span className={s.checkTitle}>{check.title}</span>
            <span className={s.small}>{check.note}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

export const Report = ({ question, about }: { question: string; about: string }) => (
  <Shared.Report
    question={question}
    about={about}
    icon={<span aria-hidden>⚑</span>}
    classes={{ root: s.report, link: s.link }}
  />
);

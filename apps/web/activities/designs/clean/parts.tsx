import { ratingText } from "@/activities/lib/card";
import { reportHref } from "@/activities/lib/contact";
import type { ProviderSummary } from "@/activities/lib/detail";
import { DETAIL_COPY } from "@/activities/lib/detail-copy";
import { CheckIcon, PinIcon } from "@/events/components/icons";
import t from "@/events/designs/clean/tokens.module.css";
import { cx } from "@/events/lib/cx";
import s from "./detail.module.css";

// What the activity and provider pages both show.

export const Verified = () => <span className={cx(t.pill, t.pillDiscount)}>{DETAIL_COPY.verified}</span>;

export function Rating({ rating }: { rating?: { average: number; count: number } }) {
  return (
    <span className={rating && s.rating}>
      {rating && "★ "}
      {ratingText({ rating })}
    </span>
  );
}

export const Place = ({ children }: { children: string }) => (
  <span className={s.place}>
    <PinIcon />
    {children}
  </span>
);

/** The provider's logo, or their initials. */
export function Avatar({ provider, className }: { provider: ProviderSummary; className?: string }) {
  return (
    <span className={cx(s.avatar, className)} aria-hidden>
      {provider.logo ? (
        // Logos come from the CDN already sized, so no next/image.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={provider.logo.src} srcSet={provider.logo.srcSet} sizes="7.5rem" alt="" />
      ) : (
        provider.initials
      )}
    </span>
  );
}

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

/** "Something not right…? Report a concern": an email to Bloom, when there's an address for it. */
export function Report({ question, about }: { question: string; about: string }) {
  const href = reportHref(about);
  if (!href) return null;
  return (
    <p className={s.report}>
      <span aria-hidden>⚑</span>
      <span>{question}</span>
      <a href={href} className={s.link}>
        {DETAIL_COPY.report}
      </a>
    </p>
  );
}

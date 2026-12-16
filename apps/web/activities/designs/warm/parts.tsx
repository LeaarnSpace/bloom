import type { ReactNode } from "react";
import { trackAttrs } from "@bloom/tracking";
import { ratingText } from "@/activities/lib/card";
import { reportHref, type Contacts } from "@/activities/lib/contact";
import { DETAIL_COPY as COPY } from "@/activities/lib/detail-copy";
import type { ProviderCheck, ProviderSummary } from "@/activities/lib/detail";
import { DoneIcon, WhatsAppIcon } from "@/events/components/icons";
import { ExternalIcon, FlagIcon, PinIcon } from "@/events/designs/warm/icons";
import t from "@/events/designs/warm/tokens.module.css";
import s from "./detail.module.css";

// What the activity and provider pages share.

export const Rating = ({ rating }: { rating?: ProviderSummary["rating"] }) => (
  <span className={rating && s.rating}>
    {rating && "★ "}
    {ratingText({ rating })}
  </span>
);

export const Place = ({ children }: { children: string }) => (
  <span className={s.place}>
    <PinIcon />
    {children}
  </span>
);

/** Their logo, or else their initials. */
export function ProviderBadge({ provider: p, className }: { provider: ProviderSummary; className?: string }) {
  return (
    <span className={className} aria-hidden>
      {p.logo ? (
        // Logos come from the CDN already sized, so no next/image.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={p.logo.src} srcSet={p.logo.srcSet} sizes="7.5rem" alt="" />
      ) : (
        p.initials
      )}
    </span>
  );
}

export const Verified = () => <span className={s.verified}>{COPY.verified}</span>;

/** The ways to reach a provider; `ids` says whose click it was. */
export function ContactLinks({
  contacts: c,
  ids,
}: {
  contacts: Contacts;
  ids: { listingId?: string; providerId?: string };
}) {
  const track = trackAttrs("contact_click", ids);
  if (!c.whatsapp && !c.call && !c.email && !c.website) return <p className={s.note}>{COPY.noContacts}</p>;
  return (
    <div className={s.contacts}>
      {c.whatsapp && (
        <a href={c.whatsapp} target="_blank" rel="noreferrer" className={`${t.button} ${s.whatsapp}`} {...track}>
          <WhatsAppIcon />
          {COPY.whatsapp}
        </a>
      )}
      {c.call && (
        <a href={c.call.href} className={`${t.button} ${s.contact}`} {...track}>
          {COPY.call}
        </a>
      )}
      {c.email && (
        <a href={c.email} className={`${t.button} ${s.contact} ${s.outline}`} {...track}>
          {COPY.email}
        </a>
      )}
      {c.website && (
        <p className={s.website}>
          <a href={c.website.href} target="_blank" rel="noreferrer" className={s.link} {...track}>
            {COPY.website}
            <ExternalIcon />
          </a>
          <span className={s.note}>{c.website.label} · opens in a new tab</span>
        </p>
      )}
    </div>
  );
}

/** What Bloom's team checked when they approved the provider. */
export const Checks = ({ checks }: { checks: ProviderCheck[] }) => (
  <ul className={s.checks}>
    {checks.map((check) => (
      <li key={check.title}>
        <span className={s.tick} aria-hidden>
          <DoneIcon />
        </span>
        <span>
          <span className={s.checkTitle}>{check.title}</span>
          <span className={s.checkNote}>{check.note}</span>
        </span>
      </li>
    ))}
  </ul>
);

/** "Something not right…? Report a concern", when Bloom has an address to write to. */
export function Report({ question, about }: { question: string; about: string }) {
  const href = reportHref(about);
  if (!href) return null;
  return (
    <p className={s.report}>
      <FlagIcon />
      {question}
      <a href={href} className={s.reportLink}>
        {COPY.report}
      </a>
    </p>
  );
}

/** A titled part of a page; `large` for the ones clean gives its big heading. */
export function Section({
  id,
  title,
  large = false,
  className = s.box,
  children,
}: {
  id: string;
  title: string;
  large?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={className} aria-labelledby={id}>
      <h2 id={id} className={large ? s.largeTitle : s.sectionTitle}>
        {title}
      </h2>
      {children}
    </section>
  );
}

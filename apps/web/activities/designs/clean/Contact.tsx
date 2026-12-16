import { trackAttrs } from "@bloom/tracking";
import type { Contacts } from "@/activities/lib/contact";
import { DETAIL_COPY } from "@/activities/lib/detail-copy";
import { ExternalIcon } from "@/events/components/icons";
import t from "@/events/designs/clean/tokens.module.css";
import { cx } from "@/events/lib/cx";
import s from "./detail.module.css";

/** The ways to reach a provider, each only when they gave it; the first is the main button. */
export function ContactButtons({
  contacts: c,
  track,
}: {
  contacts: Contacts;
  /** Whose click to count. */
  track: { listingId?: string; providerId?: string };
}) {
  const ways = [
    c.whatsapp && { href: c.whatsapp, label: DETAIL_COPY.whatsapp, newTab: true },
    c.call && { href: c.call.href, label: DETAIL_COPY.call },
    c.email && { href: c.email, label: DETAIL_COPY.email },
  ].filter((way) => !!way);
  if (!ways.length && !c.website) return <p className={s.small}>{DETAIL_COPY.noContacts}</p>;
  const attrs = trackAttrs("contact_click", track);
  return (
    <>
      {ways.map(({ href, label, newTab }, i) => (
        <a
          key={label}
          href={href}
          target={newTab ? "_blank" : undefined}
          rel={newTab ? "noreferrer" : undefined}
          className={cx(i === 0 ? t.button : t.buttonSecondary, s.contact)}
          {...attrs}
        >
          {label}
        </a>
      ))}
      {c.website && (
        <p className={s.website}>
          <a href={c.website.href} target="_blank" rel="noreferrer" className={s.link} {...attrs}>
            {DETAIL_COPY.website}
            <ExternalIcon />
          </a>
          <span className={s.small}>
            {c.website.label}
            <span className={s.newTab}>&nbsp;&nbsp;·&nbsp;&nbsp;opens in a new tab</span>
          </span>
        </p>
      )}
    </>
  );
}

import type { ReactNode } from "react";
import { copyright, footerColumns, footerTagline, homeCopy } from "@bloom/designs/content";
import { BrandLockup } from "@bloom/designs/footer";
import { HeroIllustration } from "@bloom/designs/illustration";
import { EventsHeader } from "@/events/components/EventsHeader";
import { SearchIcon } from "@/events/components/icons";
import { siteUrl } from "@/events/lib/site";
import { RoundupForm } from "./RoundupForm";
import s from "./shell.module.css";
import t from "./tokens.module.css";

// The frame every clean What's on page sits in.

/** `events`: whether it's a What's on page (see EventsHeader). */
export function CleanPage({ children, events }: { children: ReactNode; events?: boolean }) {
  return (
    <div className={t.page}>
      <EventsHeader
        design="clean"
        events={events}
        searchIcon={<SearchIcon />}
        classes={{
          header: s.header,
          inner: s.headerInner,
          logo: s.logo,
          nav: s.nav,
          end: s.headerEnd,
          search: s.search,
          menu: { button: t.button },
          panel: { chip: t.chip },
        }}
      />
      <main>{children}</main>
      <Footer />
    </div>
  );
}

export function BloomHero() {
  return (
    <section className={s.bloomHero} aria-labelledby="bloom-hero">
      <div className={`${t.container} ${s.bloomHeroInner}`}>
        <div className={s.bloomHeroCopy}>
          <h2 id="bloom-hero" className={s.bloomHeadline}>
            Find what helps
            <br />
            your child <strong>bloom</strong>
          </h2>
          <p className={s.bloomLead}>{homeCopy.loopIntro}</p>
          <RoundupForm variant="loop" />
        </div>
        <HeroIllustration className={s.bloomArt} />
      </div>
    </section>
  );
}

export function ProviderCta() {
  return (
    <section className={s.cta}>
      <div className={`${t.container} ${s.ctaInner}`}>
        <div className={s.ctaCopy}>
          <h2 className={s.ctaTitle}>Help families discover what you offer.</h2>
          <p className={s.ctaLead}>
            List your event with clear details so parents can understand what is on and decide if it’s right for their
            child.
          </p>
        </div>
        {siteUrl.listEvent() && (
          <a href={siteUrl.listEvent()} className={s.ctaButton}>
            List your event
          </a>
        )}
      </div>
    </section>
  );
}

function Footer() {
  const trust = footerColumns[0]?.links ?? [];
  const contact = siteUrl.contact();
  return (
    <footer className={s.footer}>
      <div className={t.container}>
        <div className={s.footerTop}>
          <div className={s.footerBrand}>
            <BrandLockup classes={{ root: s.lockup, name: s.lockupName, endorsement: s.lockupEndorsement }} />
            {/* Two lines on wide screens, one paragraph on phones. */}
            <p className={s.tagline}>
              {footerTagline[0]}
              <br className={s.taglineBreak} /> {footerTagline[1]}
            </p>
          </div>
          <nav aria-label="Footer" className={s.footerNav}>
            <div className={s.footerColumn}>
              <p className={s.footerHeading}>TRUST</p>
              <ul className={s.footerLinks}>
                {trust.map((link) => (
                  <li key={link.label}>{link.label}</li>
                ))}
              </ul>
            </div>
            <div className={s.footerColumn}>
              <p className={s.footerHeading}>FOR ORGANISERS</p>
              <ul className={s.footerLinks}>
                <li>{siteUrl.listEvent() ? <a href={siteUrl.listEvent()}>List your event</a> : "List your event"}</li>
                <li>How it works</li>
                <li>{contact ? <a href={contact}>Contact us</a> : "Contact us"}</li>
              </ul>
            </div>
          </nav>
        </div>
        <p className={s.copyright}>{copyright()}</p>
      </div>
    </footer>
  );
}

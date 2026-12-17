import type { ReactNode } from "react";
import { copyright, footerColumns, footerTagline } from "@bloom/designs/content";
import { BrandLockup } from "@bloom/designs/footer";
import { SiteHeader } from "@/site/components/SiteHeader";
import { SearchIcon } from "@/site/components/icons";
import { siteUrl } from "@/site/lib/site";
import s from "./shell.module.css";
import t from "./tokens.module.css";

// The frame every clean page sits in (What's on, activities, providers).

/** `events`: whether it's a What's on page (see SiteHeader). */
export function CleanPage({ children, events }: { children: ReactNode; events?: boolean }) {
  return (
    <div className={t.page}>
      <SiteHeader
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

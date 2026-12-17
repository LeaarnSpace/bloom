import type { ReactNode } from "react";
import { copyright } from "@bloom/designs/content";
import { BrandLockup, FooterColumns, FooterTagline } from "@bloom/designs/footer";
import { warmMenu } from "@bloom/designs/warm-menu";
import { SiteHeader } from "@/site/components/SiteHeader";
import { siteUrl } from "@/site/lib/site";
import { SearchIcon } from "./icons";
import s from "./shell.module.css";
import t from "./tokens.module.css";

// The frame every warm What's on page sits in (Figma 1884:39347: "Nav",
// "Hero" at the bottom, "Footer").

/** `events`: whether it's a What's on page (see SiteHeader). */
export function WarmPage({ children, events }: { children: ReactNode; events?: boolean }) {
  return (
    <div className={t.page}>
      <SiteHeader
        design="warm"
        events={events}
        searchIcon={<SearchIcon />}
        panelTop
        classes={{
          header: s.header,
          inner: s.headerInner,
          logo: s.logo,
          nav: s.nav,
          end: s.headerEnd,
          search: s.search,
          phoneButton: warmMenu.open,
          menu: { ...warmMenu, search: s.menuSearch },
          panel: {
            root: warmMenu.root,
            top: s.panelTop,
            bar: s.panelBar,
            back: s.panelBack,
            field: s.panelField,
            input: s.panelInput,
            clear: s.panelClear,
            body: s.panelBody,
            clearRecent: s.panelClearRecent,
            chip: s.panelChip,
            tile: s.panelTile,
          },
        }}
      />
      <main>{children}</main>
      <Footer />
    </div>
  );
}

function Footer() {
  return (
    <footer className={s.footer}>
      <div className={s.footerInner}>
        <div className={s.footerTop}>
          <div className={s.footerBrand}>
            <BrandLockup classes={{ name: s.lockupName, endorsement: s.lockupEndorsement }} />
            <FooterTagline className={s.tagline} />
          </div>
          <nav aria-label="Footer">
            <FooterColumns
              classes={{ root: s.footerNav, heading: s.footerHeading, links: s.footerLinks }}
              contactEmail={siteUrl.contactEmail()}
              providerAppUrl={siteUrl.providerApp()}
            />
          </nav>
        </div>
        <hr className={s.rule} />
        <p className={s.copyright}>{copyright()}</p>
      </div>
    </footer>
  );
}

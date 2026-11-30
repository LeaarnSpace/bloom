import { copyrightNotice } from "@bloom/core";
import { BloomLockup } from "../brand/Brand";
import s from "./Layout.module.css";

// Figma footer (shared across the provider frames). Links go to the public
// site, which is a separate app.
const COLUMNS = [
  {
    title: "DISCOVER",
    links: [
      ["Browse activities", "/browse"],
      ["By area", "/areas"],
      ["Online programmes", "/online"],
    ],
  },
  {
    title: "LEARN",
    links: [
      ["Library", "/library"],
      ["Community", "/community"],
      ["Guides for parents", "/guides"],
    ],
  },
  {
    title: "PROVIDERS",
    links: [
      ["List your programme", "/providers"],
      ["How it works", "/providers/how-it-works"],
      ["Contact us", "/contact"],
    ],
  },
] as const;

export function SiteFooter({ siteUrl = "https://bloom.ng" }: { siteUrl?: string }) {
  return (
    <footer className={s.footer}>
      <div className={s.footerInner}>
        <div className={s.footerTop}>
          <div className={s.footerBrand}>
            <BloomLockup />
            <p className={s.tagline}>
              Helping parents in Nigeria find
              <br />
              the right opportunities for their children.
            </p>
          </div>
          <div className={s.footerColumns}>
            {COLUMNS.map((col) => (
              <nav key={col.title} className={s.footerCol} aria-label={col.title.toLowerCase()}>
                <p className={s.footerHeading}>{col.title}</p>
                <ul>
                  {col.links.map(([label, path]) => (
                    <li key={label}>
                      <a href={siteUrl + path}>{label}</a>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>
        <p className={s.copyright}>{copyrightNotice()}</p>
      </div>
    </footer>
  );
}

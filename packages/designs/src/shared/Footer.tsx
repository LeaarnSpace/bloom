import { footerColumns, footerTagline, type FooterLink } from "./content";
import s from "./footer.module.css";

// Structure shared by every design's footer; designs only supply class names.

export interface LockupClasses {
  root?: string;
  name?: string;
  endorsement?: string;
}

// "Bloom / BY LEARNSPACE" (Figma component "Lockup / Bloom by Learnspace", icon off).
export function BrandLockup({ classes }: { classes: LockupClasses }) {
  return (
    <div className={classes.root}>
      <p className={classes.name}>Bloom</p>
      <p className={classes.endorsement}>BY LEARNSPACE</p>
    </div>
  );
}

export function FooterTagline({ className }: { className?: string }) {
  return (
    <p className={className}>
      {footerTagline[0]}
      <br />
      {footerTagline[1]}
    </p>
  );
}

export interface FooterColumnsClasses {
  root?: string;
  column?: string;
  heading?: string;
  links?: string;
}

/** Where the footer's links go; a link whose address isn't given is plain text. */
export interface FooterLinkTargets {
  contactEmail?: string;
  /** The provider app ("List your programme"), e.g. https://provider.bloom.ng */
  providerAppUrl?: string;
}

function hrefFor(link: FooterLink, { contactEmail, providerAppUrl }: FooterLinkTargets): string | undefined {
  if (link.to === "contact") return contactEmail ? `mailto:${contactEmail}` : undefined;
  if (link.to === "providerApp") return providerAppUrl;
  return undefined;
}

// Links without a destination yet are plain text.
export function FooterColumns({
  classes,
  contactEmail,
  providerAppUrl,
}: { classes: FooterColumnsClasses } & FooterLinkTargets) {
  return (
    <div className={classes.root}>
      {footerColumns.map((col) => (
        <div key={col.heading} className={classes.column}>
          <p className={classes.heading}>{col.heading}</p>
          <ul className={classes.links}>
            {col.links.map((link) => {
              const href = hrefFor(link, { contactEmail, providerAppUrl });
              return (
                <li key={link.label}>
                  {href ? (
                    <a href={href} className={s.link}>
                      {link.label}
                    </a>
                  ) : (
                    link.label
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

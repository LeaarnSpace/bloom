import Link from "next/link";
import { cx } from "@/events/lib/cx";
import s from "./crumbs.module.css";

export interface Crumb {
  label: string;
  /** Missing on the last one: the page we're on. */
  href?: string;
}

/**
 * "← Back  Activities / STEM / Robotics", under the header of every page that
 * has one. Both designs use this one row, so it stays put when the design is
 * switched; they only colour it (crumbs.module.css).
 */
export function Crumbs({
  back,
  path,
  filled = false,
}: {
  /** Where "← Back" goes. With it, phones show only this. */
  back?: string;
  path: Crumb[];
  /** Keep the band's colour on phones, where what follows has it too. */
  filled?: boolean;
}) {
  return (
    <nav className={cx(s.crumbs, filled && s.filled)} aria-label="Breadcrumb">
      <div className={s.inner}>
        {back && (
          <Link href={back} className={s.back}>
            ←&nbsp;&nbsp;Back
          </Link>
        )}
        <ol className={cx(s.path, back && s.wideOnly)}>
          {path.map(({ label, href }) => (
            <li key={label} aria-current={href ? undefined : "page"}>
              {href ? <Link href={href}>{label}</Link> : label}
            </li>
          ))}
        </ol>
      </div>
    </nav>
  );
}

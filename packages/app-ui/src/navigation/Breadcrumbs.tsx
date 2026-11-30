import Link from "next/link";
import s from "./Navigation.module.css";

export interface Crumb {
  label: string;
  href?: string;
}

// Figma "Breadcrumb" bar (439:9587): "← Back" then the path. The last crumb
// is the current page.
export function Breadcrumbs({ backHref, crumbs }: { backHref: string; crumbs: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb" className={s.crumbBar}>
      <div className={s.crumbInner}>
        <Link href={backHref} className={s.back}>
          <span aria-hidden="true">←&nbsp;&nbsp;</span>Back
        </Link>
        <ol className={s.crumbs}>
          {crumbs.map((c, i) => (
            <li key={i} aria-current={i === crumbs.length - 1 ? "page" : undefined}>
              {c.href ? <Link href={c.href}>{c.label}</Link> : c.label}
            </li>
          ))}
        </ol>
      </div>
    </nav>
  );
}

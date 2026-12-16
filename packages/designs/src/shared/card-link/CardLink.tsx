import s from "./card-link.module.css";

/** Makes the whole card (position: relative) one link, drawn over its contents. */
export function CardLink({ href, label }: { href: string; label: string }) {
  return <a href={href} className={s.link} aria-label={label} />;
}

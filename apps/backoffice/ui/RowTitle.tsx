import Link from "next/link";
import type { ReactNode } from "react";
import s from "./RowTitle.module.css";

const PALETTE = ["blue", "amber", "green", "red", "purple", "teal"] as const;

// The same name always gets the same colour.
function toneFor(name: string) {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return PALETTE[Math.abs(h) % PALETTE.length]!;
}

function initials(name: string) {
  const words = name.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w));
  return (
    words
      .slice(0, 2)
      .map((w) => w.match(/[\p{L}\p{N}]/u)![0]!.toUpperCase())
      .join("") || "?"
  );
}

// First cell of a list row: a picture (or coloured initials), the name as a
// link and a muted line underneath.
export function RowTitle({
  href,
  title,
  subtitle,
  imageSrc,
  shape = "round",
}: {
  href: string;
  title: string;
  subtitle?: ReactNode;
  imageSrc?: string;
  /** "round" for people and organisations, "square" for things. */
  shape?: "round" | "square";
}) {
  return (
    <span className={s.row}>
      {imageSrc ? (
        // Admin-only pages, so not next/image.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={imageSrc} alt="" className={`${s.pic} ${s[shape]}`} loading="lazy" />
      ) : (
        <span className={`${s.pic} ${s[shape]} ${s[toneFor(title)]}`} aria-hidden>
          {initials(title)}
        </span>
      )}
      <span className={s.text}>
        <Link href={href} className={s.title}>
          {title}
        </Link>
        {subtitle && <span className={s.subtitle}>{subtitle}</span>}
      </span>
    </span>
  );
}

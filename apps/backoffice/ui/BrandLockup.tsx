import { cx } from "@bloom/core";
import { BACK_OFFICE_RED } from "@bloom/brand-icon/icon-svg";
import { BloomIcon } from "@bloom/brand-icon/logo";
import s from "./BrandLockup.module.css";

// The back office's brand: the red icon, as tall as "Bloom" and the product
// name stacked beside it (top of the B to the bottom of the product name),
// with the two B's lined up. Used in the sidebar and on the sign-in panel.
//
// Size it by setting --name-size, --product-size and --line-gap on
// `className`; `tone` picks the text colours for a light or dark background.
export function BrandLockup({
  product,
  tone = "light-bg",
  className,
}: {
  product: string;
  tone?: "light-bg" | "dark-bg";
  className?: string;
}) {
  return (
    <span className={cx(s.lockup, s[tone], className)}>
      <BloomIcon colour={BACK_OFFICE_RED} className={s.icon} />
      <span className={s.words}>
        <span className={s.name}>Bloom</span>
        <span className={s.product}>{product}</span>
      </span>
    </span>
  );
}

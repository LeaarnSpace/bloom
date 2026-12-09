import { BloomLogo } from "@bloom/brand-icon/logo";
import s from "./Brand.module.css";

// The header logo: the gradient icon and "Bloom" (one copy, in @bloom/brand-icon).
export { BloomLogo };

// Footer lockup (Figma "Lockup / Bloom by Learnspace", 124:1530): the name and
// "BY LEARNSPACE", no icon.
export function BloomLockup() {
  return (
    <span className={s.lockup}>
      <span className={s.lockupName}>Bloom</span>
      <span className={s.lockupBy}>BY LEARNSPACE</span>
    </span>
  );
}

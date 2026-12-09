import { PROVIDER_BLACK } from "@bloom/brand-icon/icon-svg";
import { BloomLogo as Logo } from "@bloom/brand-icon/logo";
import s from "./Brand.module.css";

// The header logo: the solid black icon and "Bloom"
// (logos/Bloom-Solid-Logo-Wordmark-Black-*; one copy, in @bloom/brand-icon).
export function BloomLogo({ className }: { className?: string }) {
  return <Logo colour={PROVIDER_BLACK} className={className} />;
}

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

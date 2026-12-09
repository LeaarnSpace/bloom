import { BloomLogo } from "@bloom/brand-icon/logo";
import s from "../auth.module.css";

// The dark panel beside the sign-in and waiting-for-access forms: the Bloom
// logo in white, and the product name.
export function BrandPanel() {
  return (
    <section className={s.brandPanel} aria-hidden>
      <BloomLogo tone="light" className={s.logo} />
      <p className={s.product}>Back office</p>
    </section>
  );
}

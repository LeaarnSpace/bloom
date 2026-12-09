import { BrandLockup } from "@/ui";
import s from "../auth.module.css";

// The dark panel beside the sign-in and waiting-for-access forms: the back
// office's brand, large, at the bottom.
export function BrandPanel() {
  return (
    <section className={s.brandPanel} aria-hidden>
      <BrandLockup product="Back office" tone="dark-bg" className={s.lockup} />
    </section>
  );
}

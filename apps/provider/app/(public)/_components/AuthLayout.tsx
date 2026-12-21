import { BulletList, Eyebrow, Lead, PageTitle, Section, TextLink } from "@bloom/app-ui";
import type { ReactNode } from "react";
import phone from "@/app/_components/phoneIntro.module.css";
import s from "./AuthLayout.module.css";

// Figma "Section — Auth" (439:9144, 754:12930, 754:13120): copy and benefits
// on the left, a 500px card on the right.
export function AuthLayout({
  eyebrow,
  title,
  lead,
  bullets,
  backHref,
  children,
}: {
  eyebrow: string;
  title: ReactNode;
  lead: ReactNode;
  bullets: string[];
  backHref?: string;
  children: ReactNode;
}) {
  return (
    <Section tone="subtle" spacing="auth" className={phone.phoneIntro}>
      {backHref && (
        <div className={s.back}>
          <TextLink href={backHref} size="md" arrow="back">
            Back
          </TextLink>
        </div>
      )}
      <div className={s.columns}>
        <div className={s.copy}>
          <Eyebrow>{eyebrow}</Eyebrow>
          <PageTitle size="hero">{title}</PageTitle>
          <Lead>{lead}</Lead>
          <div className={s.bullets}>
            <BulletList items={bullets} size="md" />
          </div>
        </div>
        <div className={s.card}>{children}</div>
      </div>
    </Section>
  );
}

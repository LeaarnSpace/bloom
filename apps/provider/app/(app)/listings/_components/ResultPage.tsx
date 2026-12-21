import { ButtonRow, Lead, PageTitle, Section } from "@bloom/app-ui";
import type { ReactNode } from "react";
import s from "./result.module.css";

// Figma "Section — Confirmation" (439:10277 / 439:10292).
export function ResultPage({ title, lead, actions }: { title: ReactNode; lead: ReactNode; actions: ReactNode }) {
  return (
    <Section tone="subtle" spacing="auth" className={s.result}>
      <div className={s.stack}>
        <PageTitle size="hero">{title}</PageTitle>
        <Lead>{lead}</Lead>
        <ButtonRow stack>{actions}</ButtonRow>
      </div>
    </Section>
  );
}

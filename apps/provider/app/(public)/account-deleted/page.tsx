import { ButtonLink, ButtonRow, Lead, PageTitle, Section } from "@bloom/app-ui";
import type { Metadata } from "next";
import s from "./deleted.module.css";

export const metadata: Metadata = { title: "Account deleted" };

// Shown after "Delete my account". In the style of the result pages (439:10290).
export default function AccountDeletedPage() {
  return (
    <Section tone="subtle" spacing="auth">
      <div className={s.stack}>
        <PageTitle size="hero">Account deleted</PageTitle>
        <Lead>
          Your profile and listings are no longer on Bloom. You are welcome back any time: sign up with the same email
          to start a new account.
        </Lead>
        <ButtonRow>
          <ButtonLink href="/">Back to Bloom for providers</ButtonLink>
        </ButtonRow>
      </div>
    </Section>
  );
}

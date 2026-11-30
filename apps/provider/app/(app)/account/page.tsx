import { Alert, ButtonLink, Card, PageIntro, Section } from "@bloom/app-ui";
import type { Metadata } from "next";
import { SubmitButton } from "@/app/_components/SubmitButton";
import { requestChangeCode } from "@/app/actions/account";
import { signOut } from "@/app/actions/auth";
import { displayPhone } from "@/lib/provider-view";
import { requireUser } from "@/lib/session";
import { ChangeIdentifierForm } from "./_components/AccountForms";
import s from "./_components/account.module.css";

export const metadata: Metadata = { title: "Account" };

// The account menu's "Account" entry (921:28). The page itself isn't drawn.
export default async function AccountPage({ searchParams }: { searchParams: Promise<{ changed?: string }> }) {
  const user = await requireUser();
  const { changed } = await searchParams;

  return (
    <>
      <Section tone="subtle" spacing="intro">
        <PageIntro
          eyebrow="ACCOUNT"
          title="Your account"
          lead="How you sign in to Bloom. Your public contact details are on your profile."
        />
      </Section>
      <Section spacing="content">
        <div className={s.column}>
          {(changed === "email" || changed === "phone") && (
            <Alert tone="success" title={changed === "email" ? "Email updated" : "Phone number updated"}>
              Use it the next time you log in.
            </Alert>
          )}
          <Card variant="form">
            <h2 className={s.cardTitle}>Sign-in details</h2>
            <dl className={s.facts}>
              <div>
                <dt>Email</dt>
                <dd>{user.email ?? "Not added"}</dd>
              </div>
              <div>
                <dt>Phone</dt>
                <dd>{user.phone ? displayPhone(user.phone) : "Not added"}</dd>
              </div>
            </dl>
            <ChangeIdentifierForm action={requestChangeCode} />
          </Card>
          <Card variant="form">
            <h2 className={s.cardTitle}>Log out</h2>
            <p className={s.body}>You will need a new code to log back in on this device.</p>
            <form action={signOut}>
              <SubmitButton variant="secondary">Log out</SubmitButton>
            </form>
          </Card>
          <Card variant="form">
            <h2 className={s.cardTitle}>Delete account</h2>
            <p className={s.body}>Removes your profile, listings and enquiries from Bloom. This can’t be undone.</p>
            <div>
              <ButtonLink href="/account/delete" variant="danger">
                Delete account
              </ButtonLink>
            </div>
          </Card>
        </div>
      </Section>
    </>
  );
}

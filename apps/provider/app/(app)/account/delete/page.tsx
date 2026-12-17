import { Card, PageIntro, Section } from "@bloom/app-ui";
import type { Metadata } from "next";
import { deleteAccount } from "@/app/actions/account";
import { getCurrentProvider, requireUser } from "@/lib/session";
import { services } from "@/services";
import { DeleteAccountForm } from "../_components/AccountForms";
import s from "../_components/account.module.css";

export const metadata: Metadata = { title: "Delete account" };

export default async function DeleteAccountPage() {
  const [, provider, retentionDays] = await Promise.all([
    requireUser(),
    getCurrentProvider(),
    services.accounts.retentionDays(),
  ]);
  // The port has no count, so this reads the provider's listings to count them.
  const listings = provider ? (await services.listings.listByProvider(provider.id)).length : 0;

  return (
    <>
      <Section tone="subtle" spacing="intro">
        <PageIntro
          eyebrow="ACCOUNT"
          title="Delete your account?"
          lead="Your profile and listings come off Bloom straight away and you won’t be able to log in to this account. You can sign up again with the same email, as a new account."
        />
      </Section>
      <Section spacing="content">
        <div className={s.column}>
          <Card variant="form">
            <dl className={s.facts}>
              <div>
                <dt>Provider profile</dt>
                <dd>{provider ? provider.name : "None"}</dd>
              </div>
              <div>
                <dt>Listings taken off Bloom</dt>
                <dd>{listings}</dd>
              </div>
              <div>
                <dt>Your details and documents</dt>
                <dd>Kept privately for {retentionDays} days, then removed</dd>
              </div>
            </dl>
            <DeleteAccountForm action={deleteAccount} />
          </Card>
        </div>
      </Section>
    </>
  );
}

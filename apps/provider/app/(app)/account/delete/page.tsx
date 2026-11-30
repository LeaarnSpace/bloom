import { Card, PageIntro, Section } from "@bloom/app-ui";
import type { Metadata } from "next";
import { deleteAccount } from "@/app/actions/account";
import { getCurrentProvider, requireUser } from "@/lib/session";
import { services } from "@/services";
import { DeleteAccountForm } from "../_components/AccountForms";
import s from "../_components/account.module.css";

export const metadata: Metadata = { title: "Delete account" };

export default async function DeleteAccountPage() {
  await requireUser();
  const provider = await getCurrentProvider();
  const listings = provider ? (await services.listings.listByProvider(provider.id)).length : 0;
  const enquiries = provider ? (await services.enquiries.listByProvider(provider.id)).length : 0;

  return (
    <>
      <Section tone="subtle" spacing="intro">
        <PageIntro
          eyebrow="ACCOUNT"
          title="Delete your account?"
          lead="This removes everything below from Bloom straight away. It can’t be undone."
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
                <dt>Listings</dt>
                <dd>{listings}</dd>
              </div>
              <div>
                <dt>Enquiries</dt>
                <dd>{enquiries}</dd>
              </div>
              <div>
                <dt>Uploaded documents</dt>
                <dd>All removed</dd>
              </div>
            </dl>
            <DeleteAccountForm action={deleteAccount} />
          </Card>
        </div>
      </Section>
    </>
  );
}

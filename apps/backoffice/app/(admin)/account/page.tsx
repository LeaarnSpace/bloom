import type { Metadata } from "next";
import { requireAdmin, roleLabel } from "@/lib/auth";
import { Card, CardHeader, DescriptionList, PageBody, PageHeader, SubmitButton } from "@/ui";
import { signOut } from "../actions";

export const metadata: Metadata = { title: "Account · Bloom back office" };

export default async function AccountPage() {
  const admin = await requireAdmin();
  return (
    <>
      <PageHeader eyebrow="Account" title="Your account" />
      <PageBody>
        <Card aria-labelledby="account-details">
          <CardHeader id="account-details" eyebrow="Signed in as" title={admin.name || admin.email} />
          <DescriptionList
            items={[
              { term: "Name", detail: admin.name || "Not set" },
              { term: "Email", detail: admin.email },
              { term: "Role", detail: roleLabel(admin.role) },
            ]}
          />
        </Card>
        <form action={signOut}>
          <SubmitButton variant="secondary">Sign out</SubmitButton>
        </form>
      </PageBody>
    </>
  );
}

import { Card, PageIntro, Section } from "@bloom/app-ui";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { VerifyForm } from "@/app/(public)/_components/VerifyForm";
import { cancelChange, verifyChangeCode } from "@/app/actions/account";
import { readPending } from "@/lib/pending-login";
import { requireUser } from "@/lib/session";
import s from "../_components/account.module.css";

export const metadata: Metadata = { title: "Confirm your new details" };

// Re-verification for a new email or phone: the same code card as sign-in (754:12930).
export default async function AccountVerifyPage() {
  await requireUser();
  const pending = await readPending();
  if (!pending || pending.intent !== "change") redirect("/account");
  const email = pending.to.kind === "email";

  return (
    <>
      <Section tone="subtle" spacing="intro">
        <PageIntro
          eyebrow="ACCOUNT"
          title={`Check your ${email ? "email" : "phone"}`}
          lead={`We sent a 6-digit code ${email ? "to" : "by text message to"} ${pending.to.value}. It stays valid for 10 minutes. Your sign-in details change once you enter it.`}
        />
      </Section>
      <Section spacing="content">
        <Card variant="form" className={s.narrow}>
          <VerifyForm
            action={verifyChangeCode}
            sentAt={pending.sentAt}
            differentLabel="Cancel and keep my current details"
            startOverAction={cancelChange}
          />
        </Card>
      </Section>
    </>
  );
}

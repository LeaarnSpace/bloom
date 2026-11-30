import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { OnboardingStepper } from "@/app/_components/OnboardingStepper";
import { startOver, verifySignInCode } from "@/app/actions/auth";
import { readPending } from "@/lib/pending-login";
import { getCurrentUser } from "@/lib/session";
import { AuthLayout } from "../_components/AuthLayout";
import { LOGIN_BULLETS, SIGNUP_BULLETS } from "../_components/copy";
import { VerifyForm } from "../_components/VerifyForm";

export const metadata: Metadata = { title: "Enter your code" };

// Figma 754:12930 "Provider Verify code" (and its error state, 754:13021).
export default async function VerifyPage() {
  if (await getCurrentUser()) redirect("/dashboard");
  const pending = await readPending();
  if (!pending || pending.intent === "change") redirect("/login");

  const email = pending.to.kind === "email";
  const signup = pending.intent === "signup";
  return (
    <>
      {signup && <OnboardingStepper current={0} />}
      <AuthLayout
        eyebrow={signup ? "STEP 1 OF 4" : "LOG IN"}
        title={
          <>
            Check your
            <br />
            {email ? "email" : "phone"}
          </>
        }
        lead={
          email
            ? `We sent a 6-digit code to ${pending.to.value}. It stays valid for 10 minutes. If you can’t see it, check your spam folder.`
            : `We sent a 6-digit code by text message to ${pending.to.value}. It stays valid for 10 minutes.`
        }
        bullets={signup ? SIGNUP_BULLETS : LOGIN_BULLETS}
      >
        <VerifyForm
          action={verifySignInCode}
          sentAt={pending.sentAt}
          differentLabel={email ? "Use a different email" : "Use a different number"}
          startOverAction={startOver.bind(null, pending.intent)}
        />
      </AuthLayout>
    </>
  );
}

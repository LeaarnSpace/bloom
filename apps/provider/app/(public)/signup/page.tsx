import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { OnboardingStepper } from "@/app/_components/OnboardingStepper";
import { requestSignInCode } from "@/app/actions/auth";
import { getCurrentUser } from "@/lib/session";
import { AuthLayout } from "../_components/AuthLayout";
import { SIGNUP_BULLETS } from "../_components/copy";
import { IdentifierForm } from "../_components/IdentifierForm";

export const metadata: Metadata = { title: "Create a provider account" };

// Figma 439:9120 "Provider Create account". Email or phone: the design shows
// email only; Bloom also signs in with Nigerian mobile numbers.
export default async function SignUpPage() {
  if (await getCurrentUser()) redirect("/dashboard");
  return (
    <>
      <OnboardingStepper current={0} />
      <AuthLayout
        backHref="/"
        eyebrow="STEP 1 OF 4"
        title={
          <>
            Create your
            <br />
            provider account
          </>
        }
        lead="Start with your email or phone number. We will send a 6-digit code to confirm it, so there is no password to set. Next, you will add your profile and credentials."
        bullets={SIGNUP_BULLETS}
      >
        <IdentifierForm
          action={requestSignInCode.bind(null, "signup")}
          hint="We will send you a 6-digit code to confirm it. No password needed."
          terms="By continuing you agree to Bloom’s Terms and Provider Guidelines."
          switchText="Already have an account?"
          switchLink="Log in"
          switchHref="/login"
        />
      </AuthLayout>
    </>
  );
}

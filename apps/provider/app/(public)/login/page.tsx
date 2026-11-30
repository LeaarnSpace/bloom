import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requestSignInCode } from "@/app/actions/auth";
import { getCurrentUser } from "@/lib/session";
import { AuthLayout } from "../_components/AuthLayout";
import { LOGIN_BULLETS } from "../_components/copy";
import { IdentifierForm } from "../_components/IdentifierForm";

export const metadata: Metadata = { title: "Log in" };

// Figma 754:13120 "Provider Log in".
export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/dashboard");
  return (
    <AuthLayout
      backHref="/"
      eyebrow="LOG IN"
      title={
        <>
          Log in to your
          <br />
          provider account
        </>
      }
      lead="Enter your email or phone number and we will send you a 6-digit code. No password needed."
      bullets={LOGIN_BULLETS}
    >
      <IdentifierForm
        action={requestSignInCode.bind(null, "login")}
        hint="We will send you a 6-digit code. No password needed."
        switchText="New to Bloom?"
        switchLink="Create a provider account"
        switchHref="/signup"
      />
    </AuthLayout>
  );
}

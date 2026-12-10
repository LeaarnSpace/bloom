import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSignedInStaff, NO_ACCESS_PATH } from "@/lib/auth";
import { firstParam } from "@bloom/core";
import { env } from "@/lib/env";
import { Notice } from "@/ui";
import s from "../auth.module.css";
import { BrandPanel } from "../_components/BrandPanel";
import { GoogleSignIn } from "./GoogleSignIn";

export const metadata: Metadata = { title: "Sign in · Bloom back office" };

// Google sign-in sends failures back as ?error=<code>.
const ERRORS: Record<string, string> = {
  domain_not_allowed: "That isn’t a company Google account. Sign in with your work email.",
  access_denied: "Google sign-in was cancelled.",
};

type Params = Record<string, string | string[] | undefined>;

export default async function LoginPage({ searchParams }: { searchParams: Promise<Params> }) {
  const staff = await getSignedInStaff();
  if (staff) redirect(staff.role ? "/" : NO_ACCESS_PATH);

  const errorCode = firstParam((await searchParams).error);
  const error = errorCode ? (ERRORS[errorCode] ?? "Sign-in didn’t work. Please try again.") : undefined;
  const ready = env.google && env.allowedDomains.length > 0;

  return (
    <div className={s.screen}>
      <BrandPanel />
      <section className={s.formPanel}>
        <div className={s.formInner}>
          <h1 className={s.title}>Sign in</h1>
          <p className={s.lead}>Sign in with your company Google account.</p>
          <div className={s.form}>
            {error && <Notice tone="error">{error}</Notice>}
            {ready ? (
              <GoogleSignIn />
            ) : (
              <Notice>
                Google sign-in isn’t set up yet. Add GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET and ALLOWED_EMAIL_DOMAINS to
                the environment.
              </Notice>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

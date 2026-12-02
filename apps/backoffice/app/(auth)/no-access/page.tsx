import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { adminLabel, getSignedInStaff, LOGIN_PATH } from "@/lib/auth";
import { SubmitButton } from "@/ui";
import { signOut } from "../../(admin)/actions";
import s from "../auth.module.css";

export const metadata: Metadata = { title: "Waiting for access · Bloom back office" };

// Signed in with a company account, but no role yet. A Super Admin gives roles
// on the Staff page; the next page load after that lets them in.
export default async function NoAccessPage() {
  const staff = await getSignedInStaff();
  if (!staff) redirect(LOGIN_PATH);
  if (staff.role) redirect("/");

  return (
    <div className={s.screen}>
      <section className={s.brandPanel} aria-hidden>
        <span className={s.mark}>B</span>
        <p className={s.brandName}>
          Bloom <span>Back office</span>
        </p>
      </section>
      <section className={s.formPanel}>
        <div className={s.formInner}>
          <h1 className={s.title}>Waiting for access</h1>
          <p className={s.lead}>
            You’re signed in as {adminLabel(staff)} ({staff.email}). Ask a Super Admin to give you a role on the Staff
            page, then reload this page.
          </p>
          <form action={signOut} className={s.form}>
            <SubmitButton variant="secondary">Sign out</SubmitButton>
          </form>
        </div>
      </section>
    </div>
  );
}

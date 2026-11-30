"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { LOGIN_PATH } from "@/lib/auth";
import { staffAuth } from "@/lib/staff-auth";

// No admin guard: signing out must work for any session, including a broken one.
export async function signOut() {
  await staffAuth.api.signOut({ headers: await headers() });
  redirect(LOGIN_PATH);
}

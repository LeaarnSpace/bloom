import { cookies } from "next/headers";
import { ONE_YEAR_SECONDS } from "@bloom/core";
import { DESIGN_COOKIE } from "./resolve";

export async function readDesignCookie(): Promise<string | undefined> {
  return (await cookies()).get(DESIGN_COOKIE)?.value;
}

// Set COOKIE_DOMAIN=.bloom.ng in production so the choice is shared with the subdomain apps.
export async function writeDesignCookie(value: string): Promise<void> {
  (await cookies()).set(DESIGN_COOKIE, value, {
    path: "/",
    maxAge: ONE_YEAR_SECONDS,
    sameSite: "lax",
    domain: process.env.COOKIE_DOMAIN || undefined,
  });
}

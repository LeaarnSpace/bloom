import type { Enquiry, Listing, Provider, User } from "@bloom/core";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { services } from "@/services";

// Provider-app session. Separate cookie from apps/web, so signing in here
// never signs anyone into another Bloom app.
export const SESSION_COOKIE = "bloom-provider-session";
const SESSION_MAX_AGE = 30 * 24 * 60 * 60;

export const LOGIN_PATH = "/login";

export async function startSession(token: string) {
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await services.auth.signOut(token);
  jar.delete(SESSION_COOKIE);
}

// Once per request, however many components ask.
export const getCurrentUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return token ? services.auth.getUser(token) : null;
});

export async function requireUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) redirect(LOGIN_PATH);
  return user;
}

export const getCurrentProvider = cache(async (): Promise<Provider | null> => {
  const user = await getCurrentUser();
  return user?.providerId ? services.providers.getById(user.providerId) : null;
});

// Signed in with a provider profile. Accounts without one are sent to
// onboarding step 2 to create it.
export async function requireProvider(): Promise<{ user: User; provider: Provider }> {
  const user = await requireUser();
  const provider = await getCurrentProvider();
  if (!provider) redirect("/profile/details");
  return { user, provider };
}

// Where a provider lands after signing in: unfinished onboarding resumes at
// the next step; everyone else goes to the dashboard.
export function homePathFor(provider: Provider | null): string {
  if (!provider) return "/profile/details";
  if (provider.publishedAt) return "/dashboard";
  return provider.verificationSubmittedAt ? "/profile/preview" : "/profile/credentials";
}

// One of the signed-in provider's listings, or a 404 (never reveals that
// another provider's listing exists).
export async function requireListing(id: string): Promise<{ user: User; provider: Provider; listing: Listing }> {
  const { user, provider } = await requireProvider();
  const listing = await services.listings.getById(id);
  if (!listing || listing.providerId !== provider.id) notFound();
  return { user, provider, listing };
}

// One of the signed-in provider's enquiries, or a 404.
export async function requireEnquiry(id: string): Promise<{ provider: Provider; enquiry: Enquiry }> {
  const { provider } = await requireProvider();
  const enquiry = await services.enquiries.getById(id);
  if (!enquiry || enquiry.providerId !== provider.id) notFound();
  return { provider, enquiry };
}

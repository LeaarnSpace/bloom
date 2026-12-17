import { SESSION_TTL_MS, type Enquiry, type Listing, type Provider, type User } from "@bloom/core";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { services } from "@/services";

// Provider-app session. Separate cookie from apps/web, so signing in here
// never signs anyone into another Bloom app.
export const SESSION_COOKIE = "bloom-provider-session";
const SESSION_MAX_AGE = SESSION_TTL_MS / 1000; // seconds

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

// The provider profile linked to an account, if it has one.
export async function providerOf(user: User | null): Promise<Provider | null> {
  return user?.providerId ? services.providers.getById(user.providerId) : null;
}

export const getCurrentProvider = cache(async (): Promise<Provider | null> => providerOf(await getCurrentUser()));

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

// The provider's own listing, or null (another provider's counts as missing).
export async function findOwnListing(provider: Provider, id: string): Promise<Listing | null> {
  const listing = await services.listings.getById(id);
  return listing && listing.providerId === provider.id ? listing : null;
}

// requireProvider plus their listing `id` (null when it's missing or another
// provider's). The listing is read alongside the session, not after it.
export async function requireProviderAndListing(
  id: string | null,
): Promise<{ user: User; provider: Provider; listing: Listing | null }> {
  const [{ user, provider }, found] = await Promise.all([requireProvider(), id ? services.listings.getById(id) : null]);
  return { user, provider, listing: found?.providerId === provider.id ? found : null };
}

// One of the signed-in provider's listings, or a 404 (never reveals that
// another provider's listing exists).
export async function requireListing(id: string): Promise<{ user: User; provider: Provider; listing: Listing }> {
  const { user, provider, listing } = await requireProviderAndListing(id);
  if (!listing) notFound();
  return { user, provider, listing };
}

// One of the signed-in provider's enquiries; otherwise a 404, or a redirect
// to `missing` (server actions).
export async function requireEnquiry(id: string, missing?: string): Promise<{ provider: Provider; enquiry: Enquiry }> {
  // Read alongside the session; only returned once it's theirs.
  const [{ provider }, enquiry] = await Promise.all([requireProvider(), services.enquiries.getById(id)]);
  if (!enquiry || enquiry.providerId !== provider.id) return missing ? redirect(missing) : notFound();
  return { provider, enquiry };
}

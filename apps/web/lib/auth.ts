import { cookies } from "next/headers";
import { cache } from "react";
import type { User } from "@bloom/core";
import { services } from "@/services";

// The public site has no sign-in of its own: providers use the provider app
// and staff use the back office. This only reads a session if one is present,
// for the API routes and for previewing unapproved listings.
export const SESSION_COOKIE = "bloom-session";

export const getCurrentUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return token ? services.auth.getUser(token) : null;
});

export function canManageListing(user: User | null, listing: { providerId: string }): boolean {
  return !!user && (user.role === "admin" || user.providerId === listing.providerId);
}
